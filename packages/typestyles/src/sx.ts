import { insertRules } from '#sheet';
import type { CSSProperties } from './types';
import type { CSSRule } from './serialize-style';
import { formatDeclaration } from './serialize-style';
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

/** One `:not(#\#)` adds (1,0,0) specificity; repeated once per tier. */
const SPECIFICITY_BUMP = ':not(#\\#)';

type SxDeclaration = {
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
  // Two declarations that emit to the same selector and at-rules: the later one
  // wins, as in CSS (e.g. split `borderColor` then an explicit `borderTopColor`).
  const key = conditionKey(decl);
  const existing = list.findIndex((d) => conditionKey(d) === key);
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

/** Group every declaration by camelCase property, whatever its nesting. */
function collectDeclarations(
  properties: CSSProperties,
  atRules: readonly string[],
  nested: readonly string[],
  groups: Map<string, SxDeclaration[]>,
): void {
  for (const [prop, value] of Object.entries(properties)) {
    if (value == null) continue;

    if (isNestedSelectorKey(prop)) {
      collectDeclarations(value as CSSProperties, atRules, [...nested, prop], groups);
      continue;
    }
    if (prop.startsWith('@')) {
      collectDeclarations(value as CSSProperties, [...atRules, prop], nested, groups);
      continue;
    }

    const primitive = value as string | number;
    warnIfImportant(prop, primitive);
    if (isBoxShorthand(prop) && (typeof value === 'string' || typeof value === 'number')) {
      const split = splitBoxShorthand(prop, primitive);
      if (split) {
        for (const [longhand, longValue] of Object.entries(split)) {
          pushDeclaration(groups, longhand, { atRules, nested, value: longValue });
        }
        continue;
      }
      devWarnOnce(
        `sx(): could not split \`${prop}: ${String(value)}\` into per-side longhands, so the ` +
          `shorthand is kept. A later override that sets any border side replaces all of it.`,
      );
    }
    pushDeclaration(groups, prop, { atRules, nested, value: primitive });
  }
}

function sxClassName(cfg: ClassNamingConfig, prop: string, decls: SxDeclaration[]): string {
  const scope = cfg.scopeId ? { scope: cfg.scopeId } : {};
  const only = decls.length === 1 ? decls[0] : undefined;
  const unconditioned = only && only.atRules.length === 0 && only.nested.length === 0;
  // A conditional property hashes its whole condition set, so every entry that
  // shares the class also shares the same rules in the same order.
  const payload = stableSerialize(
    unconditioned
      ? { ...scope, kind: 'sx', property: prop, value: only.value }
      : {
          ...scope,
          kind: 'sx',
          property: prop,
          conditions: decls.map((d) => [d.atRules, d.nested, d.value]),
        },
  );
  const className = `${cfg.prefix}-sx-${hashString(payload)}`;
  trackEmittedClassName(className, `sx:${payload}`);
  return className;
}

function sxRule(className: string, prop: string, tier: number, decl: SxDeclaration): CSSRule {
  const bump = SPECIFICITY_BUMP.repeat(tier);
  // Inside an at-rule the class repeats once more, so it beats the same
  // property's unconditioned rule regardless of order.
  const base =
    decl.atRules.length > 0 ? `.${className}.${className}${bump}` : `.${className}${bump}`;
  const selector = resolveSelectorChain(base, decl.nested);
  let key = selector;
  let css = `${selector} { ${formatDeclaration(prop, decl.value)}; }`;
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
  for (const [prop, decls] of groups) {
    const className = sxClassName(cfg, prop, decls);
    handle[prop] = className;
    const tier = propertyTier(prop);
    for (const decl of decls) rules.push(sxRule(className, prop, tier, decl));
  }
  for (const prop of groups.keys()) {
    for (const longhand of coveredLonghands(prop)) {
      if (!groups.has(longhand)) handle[longhand] = null;
    }
  }

  // Always unlayered: unlayered rules beat every layered component rule.
  insertRules(rules);

  (handle as { [SX_BRAND]?: true })[SX_BRAND] = true;
  return Object.freeze(handle) as SxHandleRuntime;
}

/**
 * Build `sx(entries)`: each named style object becomes a frozen handle mapping
 * property to class, backed by unlayered rules whose specificity grows with the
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
