import { insertRules } from '#sheet';
import type { CSSProperties } from './types';
import {
  resolveNestedSelector,
  serializeStyle,
  splitSelectorList,
  type CSSRule,
} from './serialize-style';
import { isNestedSelectorKey } from './selector-keys';
import { buildSxClassName, type ClassNamingConfig } from './class-naming';
import { devWarnOnce } from './cx';
import { SX_BRAND, SX_DEPTH, positionClass, type SxHandleRuntime } from './sx-brand';
import {
  hasIdOnElement,
  hasVendorPseudo,
  isolateNesting,
  stylesSubject,
  wrapIdContexts,
} from './sx-selectors';

/** One `:not(#\#)` adds (1,0,0) specificity; position n repeats it n times. */
const SPECIFICITY_BUMP = ':not(#\\#)';

/** Stand-in for the class while checking selectors. */
const SELF = '.__sx__';

/** The selector of merge position n: the position class plus n bumps. */
function positionSelectorAt(base: string, n: number): string {
  return `.${positionClass(base, n)}${SPECIFICITY_BUMP.repeat(n)}`;
}

/**
 * The selector list every rule of a handle starts from: position n is the position
 * class plus n bumps, so a later merge position outranks an earlier one on its own.
 */
function positionSelector(base: string): string {
  const selectors: string[] = [];
  for (let n = 1; n <= SX_DEPTH; n++) selectors.push(positionSelectorAt(base, n));
  return selectors.join(', ');
}

function warnOtherElement(item: string): void {
  devWarnOnce(
    `sx(): \`${item}\` styles another element, so it is ignored. sx overrides can only ` +
      `style the element itself and its pseudo-elements (\`&::before\`); style other ` +
      `elements through their own class.`,
  );
}

function warnIdOnElement(item: string): void {
  devWarnOnce(
    `sx(): \`${item}\` puts an ID selector on the element, so its rule can beat a later ` +
      `sx handle. Use a class or attribute instead.`,
  );
}

/** A nested rule with a vendor pseudo, taken out of the entry to be emitted on its own. */
interface VendorRule {
  /** The cleaned at-rule and selector keys above `key`. */
  path: readonly string[];
  key: string;
  value: CSSProperties;
}

/**
 * Set `out[key]`, keeping a value already there. Only a selector key can repeat, when
 * dropping list items makes it equal to an earlier one (`&:hover, & span` then `&:hover`).
 * Each block stays its own rule in source order, as in plain CSS: the repeat gets trailing
 * spaces, which the selector list split trims, and `uniqueKeys` keeps the rules apart.
 */
function setKey(out: Record<string, unknown>, key: string, value: unknown): void {
  let unique = key;
  while (Object.prototype.hasOwnProperty.call(out, unique)) unique += ' ';
  out[unique] = value;
}

/**
 * A copy of `properties` without the selector-list items that style another element,
 * each dropped with a warning. `parents` are the selectors `properties` applies to,
 * resolved against `SELF`; a nested item is kept only if it styles the element under
 * every one of them. Ancestor IDs and every `&` but the element's own are wrapped in
 * `:where()`, so an item adds no ID-level specificity beyond its merge position. Items
 * with a vendor pseudo go to `vendor` (with the keys above them) instead of the copy;
 * inside such an item (`vendor` is null) they stay. At-rules recurse; declarations and
 * value objects (responsive, colour mode) are kept.
 */
function restrictToSubject(
  properties: CSSProperties,
  parents: readonly string[],
  path: readonly string[],
  vendor: VendorRule[] | null,
): CSSProperties {
  const out: Record<string, unknown> = {};
  for (const [prop, value] of Object.entries(properties)) {
    if (value == null) continue;

    if (isNestedSelectorKey(prop)) {
      // Each list item on its own: a bad item is dropped, the rest are kept.
      const kept: string[] = [];
      for (const raw of splitSelectorList(prop)) {
        // A bare item (`span` in `&, span`) is not a nested selector and would
        // otherwise resolve to the element itself.
        const onSubject =
          isNestedSelectorKey(raw) &&
          parents.every((parent) => {
            const resolved = resolveNestedSelector(parent, raw);
            return resolved !== null && stylesSubject(resolved, SELF);
          });
        if (!onSubject) {
          warnOtherElement(raw);
          continue;
        }
        if (hasIdOnElement(raw)) warnIdOnElement(raw);
        const item = wrapIdContexts(isolateNesting(raw));
        if (vendor && hasVendorPseudo(item)) {
          vendor.push({
            path,
            key: item,
            value: restrictToSubject(value as CSSProperties, resolveAll(parents, item), [], null),
          });
          continue;
        }
        kept.push(item);
      }
      if (kept.length === 0) continue;
      const key = kept.join(', ');
      const next = kept.flatMap((item) => resolveAll(parents, item));
      setKey(out, key, restrictToSubject(value as CSSProperties, next, [...path, key], vendor));
      continue;
    }
    if (prop.startsWith('@')) {
      setKey(
        out,
        prop,
        restrictToSubject(value as CSSProperties, parents, [...path, prop], vendor),
      );
      continue;
    }
    out[prop] = value;
  }
  return out as CSSProperties;
}

/** `item` resolved against each parent selector. */
function resolveAll(parents: readonly string[], item: string): string[] {
  return parents.map((parent) => resolveNestedSelector(parent, item) ?? parent);
}

/**
 * Give a repeated rule key (`&` next to the element's own declarations, `&:hover` next to
 * `:hover`) a suffix, so `insertRules` keeps both rules in source order, as in plain CSS.
 * The suffix depends only on the entry, so re-registering it still dedupes.
 */
function uniqueKeys(rules: CSSRule[]): CSSRule[] {
  const seen = new Map<string, number>();
  return rules.map((rule) => {
    const count = seen.get(rule.key) ?? 0;
    seen.set(rule.key, count + 1);
    return count === 0 ? rule : { key: `${rule.key} [sx:${count}]`, css: rule.css };
  });
}

function createSxHandle(
  cfg: ClassNamingConfig,
  name: string,
  entry: CSSProperties,
): SxHandleRuntime {
  const base = buildSxClassName(cfg, name, entry);
  const options = { breakpoints: cfg.breakpoints, colorModes: cfg.colorModes };
  const vendor: VendorRule[] = [];
  const cleaned = restrictToSubject(entry, [SELF], [], vendor);
  const rules = serializeStyle(positionSelector(base), cleaned, options);
  // A browser drops a whole selector list over one vendor pseudo it does not know, so
  // those rules get one selector per position. They come after the entry's other rules,
  // which moves them later than where they were written.
  for (const { path, key, value } of vendor) {
    const rebuilt = path.reduceRight<CSSProperties>(
      (inner, outer) => ({ [outer]: inner }) as CSSProperties,
      { [key]: value } as CSSProperties,
    );
    for (let n = 1; n <= SX_DEPTH; n++) {
      rules.push(...serializeStyle(positionSelectorAt(base, n), rebuilt, options));
    }
  }
  // Always unlayered: unlayered rules beat every layered component rule.
  insertRules(uniqueKeys(rules));
  return Object.freeze({ [SX_BRAND]: true, base } as const);
}

/**
 * Build `sx(entries)`: each named style object becomes one unlayered rule whose selector
 * lists every merge position, and a frozen handle holding its base class.
 */
export function createSxFn(
  classNaming: ClassNamingConfig,
): (entries: Record<string, CSSProperties>) => Record<string, SxHandleRuntime> {
  return (entries) => {
    const out: Record<string, SxHandleRuntime> = {};
    for (const [name, entry] of Object.entries(entries)) {
      out[name] = createSxHandle(classNaming, name, entry ?? {});
    }
    return out;
  };
}
