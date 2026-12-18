import { insertRules } from '#sheet';
import type { CSSProperties } from './types';
import type { CSSRule } from './serialize-style';
import { formatDeclaration, splitSelectorList } from './serialize-style';
import { isNestedSelectorKey } from './selector-keys';
import { expandColorModesInProperties } from './color-modes';
import { expandResponsiveInProperties } from './breakpoints';
import { resolveSelectorChain } from './atomic-decompose';
import { hashString, stableSerialize, type ClassNamingConfig } from './class-naming';
import { trackEmittedClassName } from './registry';
import { devWarnOnce } from './cx';
import { coveredLonghands, propertyTier } from './sx-properties';
import { isBoxShorthand, splitBoxShorthand } from './sx-split';
import { SX_BRAND, type SxHandleRuntime } from './sx-brand';
import { splitSxKey, sxKey } from './sx-keys';
import { sxSubjectPseudo } from './sx-selectors';
import { pageBreakReplacement, resolveSxAlias } from './sx-aliases';

/** One `:not(#\#)` adds (1,0,0) specificity; repeated once per tier. */
const SPECIFICITY_BUMP = ':not(#\\#)';

type SxDeclaration = {
  /** The camelCase property to emit; differs from the handle key's for a kept vendor alias. */
  property: string;
  /** At-rule preludes, outermost first. */
  atRules: readonly string[];
  /** Nested selector keys, outermost first. */
  nested: readonly string[];
  value: string | number;
};

/** Stand-in for the class while keying: the class is only known once every declaration is in. */
const SELF = '.__sx__';

/** Same key iff the declarations emit to the same at-rules and selector (`&` is the base). */
function conditionKey(decl: Pick<SxDeclaration, 'atRules' | 'nested'>): string {
  return `${decl.atRules.join('\0')}\u0001${resolveSelectorChain(SELF, decl.nested)}`;
}

function pushDeclaration(
  groups: Map<string, SxDeclaration[]>,
  prop: string,
  decl: SxDeclaration,
): void {
  let list = groups.get(prop);
  if (!list) {
    list = [];
    groups.set(prop, list);
  }
  // Two declarations that emit the same property to the same selector and at-rules:
  // the later one wins, as in CSS (e.g. split `borderColor` then an explicit
  // `borderTopColor`). A prefixed fallback and its standard property both stay.
  const key = conditionKey(decl);
  const existing = list.findIndex((d) => d.property === decl.property && conditionKey(d) === key);
  if (existing !== -1) list.splice(existing, 1);
  list.push(decl);
}

const IMPORTANT_RE = /!\s*important/i;

/** `!important` beats every normal declaration of the property, whatever the merge order. */
function warnIfImportant(prop: string, value: string | number): void {
  if (typeof value !== 'string' || !IMPORTANT_RE.test(value)) return;
  devWarnOnce(
    `sx(): \`${prop}: ${value}\` uses !important, which opts \`${prop}\` out of last-wins, as ` +
      `in plain CSS: it beats every later override of that property (and its longhands) ` +
      `unless the later one is !important too.`,
  );
}

function warnIfPageBreak(prop: string): void {
  const replacement = pageBreakReplacement(prop);
  if (!replacement) return;
  devWarnOnce(
    `sx(): \`${prop}\` is a legacy alias of \`${replacement}\` with different values, so sx() ` +
      `keeps it as written and it does not merge with \`${replacement}\`. Prefer \`${replacement}\`.`,
  );
}

/**
 * Group every declaration by handle key: the camelCase property, prefixed with the
 * pseudo-element it styles (`::before|width`). Pseudo-classes, ancestor contexts and
 * at-rules stay conditions of that key. A selector list is read item by item, and an
 * item that styles another element is dropped with a warning.
 */
function collectDeclarations(
  properties: CSSProperties,
  atRules: readonly string[],
  nested: readonly string[],
  groups: Map<string, SxDeclaration[]>,
  pseudo = '',
): void {
  for (const [prop, value] of Object.entries(properties)) {
    if (value == null) continue;

    if (isNestedSelectorKey(prop)) {
      // Each list item on its own: a bad item is dropped, the rest are kept.
      for (const item of splitSelectorList(prop)) {
        const chain = [...nested, item];
        // A bare item (`span` in `&, span`) is not a nested selector and would
        // otherwise resolve to the element itself.
        const itemPseudo = isNestedSelectorKey(item)
          ? sxSubjectPseudo(resolveSelectorChain(SELF, chain), SELF)
          : null;
        if (itemPseudo === null) {
          devWarnOnce(
            `sx(): \`${item}\` styles another element, so it is ignored. sx overrides can only ` +
              `style the element itself and its pseudo-elements (\`&::before\`); style other ` +
              `elements through their own class.`,
          );
          continue;
        }
        collectDeclarations(value as CSSProperties, atRules, chain, groups, itemPseudo);
      }
      continue;
    }
    if (prop.startsWith('@')) {
      collectDeclarations(value as CSSProperties, [...atRules, prop], nested, groups, pseudo);
      continue;
    }

    const primitive = value as string | number;
    warnIfImportant(prop, primitive);
    warnIfPageBreak(prop);
    if (isBoxShorthand(prop) && (typeof value === 'string' || typeof value === 'number')) {
      const split = splitBoxShorthand(prop, primitive);
      if (split) {
        for (const [longhand, longValue] of Object.entries(split)) {
          pushDeclaration(groups, sxKey(pseudo, longhand), {
            property: longhand,
            atRules,
            nested,
            value: longValue,
          });
        }
        continue;
      }
      devWarnOnce(
        `sx(): could not split \`${prop}: ${String(value)}\` into per-side longhands, so the ` +
          `shorthand is kept. A later override that sets any border side replaces all of it.`,
      );
    }
    const alias = resolveSxAlias(prop);
    pushDeclaration(groups, sxKey(pseudo, alias.key), {
      property: alias.emit,
      atRules,
      nested,
      value: primitive,
    });
  }
}

/** `key` is the handle key, so a pseudo-element property never shares a class with the element's. */
function sxClassName(cfg: ClassNamingConfig, key: string, decls: SxDeclaration[]): string {
  const scope = cfg.scopeId ? { scope: cfg.scopeId } : {};
  const { property } = splitSxKey(key);
  const only = decls.length === 1 ? decls[0] : undefined;
  const unconditioned =
    only && only.atRules.length === 0 && only.nested.length === 0 && only.property === property;
  // A conditional property hashes its whole condition set, so every entry that
  // shares the class also shares the same rules in the same order. A kept vendor
  // alias hashes the property it emits.
  const payload = stableSerialize(
    unconditioned
      ? { ...scope, kind: 'sx', property: key, value: only.value }
      : {
          ...scope,
          kind: 'sx',
          property: key,
          conditions: decls.map((d) =>
            d.property === property
              ? [d.atRules, d.nested, d.value]
              : [d.atRules, d.nested, d.value, d.property],
          ),
        },
  );
  const className = `${cfg.prefix}-sx-${hashString(payload)}`;
  trackEmittedClassName(className, `sx:${payload}`);
  return className;
}

function sxRule(
  className: string,
  keyProperty: string,
  tier: number,
  decl: SxDeclaration,
): CSSRule {
  const bump = SPECIFICITY_BUMP.repeat(tier);
  // Inside an at-rule the class repeats once more, so it beats the same
  // property's unconditioned rule regardless of order.
  const base =
    decl.atRules.length > 0 ? `.${className}.${className}${bump}` : `.${className}${bump}`;
  const selector = resolveSelectorChain(base, decl.nested);
  // Sheet dedupe is by key: a kept vendor alias shares the selector with its standard property.
  let key = decl.property === keyProperty ? selector : `${selector}\u0001${decl.property}`;
  let css = `${selector} { ${formatDeclaration(decl.property, decl.value)}; }`;
  for (const at of [...decl.atRules].reverse()) {
    key = `${at}:${key}`;
    css = `${at} { ${css} }`;
  }
  return { key, css };
}

function createSxHandle(cfg: ClassNamingConfig, entry: CSSProperties): SxHandleRuntime {
  const withModes = expandColorModesInProperties(entry, cfg.colorModes, cfg.breakpoints);
  const expanded = expandResponsiveInProperties(withModes, cfg.breakpoints);

  const groups = new Map<string, SxDeclaration[]>();
  collectDeclarations(expanded, [], [], groups);

  const handle: Record<string, string | null> = {};
  const rules: CSSRule[] = [];
  for (const [key, decls] of groups) {
    const className = sxClassName(cfg, key, decls);
    handle[key] = className;
    const { property } = splitSxKey(key);
    const tier = propertyTier(property);
    for (const decl of decls) rules.push(sxRule(className, property, tier, decl));
  }
  for (const key of groups.keys()) {
    const { pseudo, property } = splitSxKey(key);
    for (const longhand of coveredLonghands(property)) {
      const covered = sxKey(pseudo, longhand);
      if (!groups.has(covered)) handle[covered] = null;
    }
  }

  // Always unlayered: unlayered rules beat every layered component rule.
  insertRules(rules);

  (handle as { [SX_BRAND]?: true })[SX_BRAND] = true;
  return Object.freeze(handle) as SxHandleRuntime;
}

/**
 * Build `sx(entries)`: each named style object becomes a frozen handle mapping
 * property (or `::pseudo|property`) to class, backed by unlayered rules whose specificity grows with the
 * property's shorthand tier.
 */
export function createSxFn(
  classNaming: ClassNamingConfig,
): (entries: Record<string, CSSProperties>) => Record<string, SxHandleRuntime> {
  return (entries) => {
    const out: Record<string, SxHandleRuntime> = {};
    for (const [name, entry] of Object.entries(entries)) {
      out[name] = createSxHandle(classNaming, entry ?? {});
    }
    return out;
  };
}
