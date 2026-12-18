import { insertRules } from '#sheet';
import type { CSSProperties } from './types';
import { serializeStyle, splitSelectorList } from './serialize-style';
import { isNestedSelectorKey } from './selector-keys';
import { resolveSelectorChain } from './atomic-decompose';
import { buildSxClassName, type ClassNamingConfig } from './class-naming';
import { devWarnOnce } from './cx';
import { SX_BRAND, SX_DEPTH, positionClass, type SxHandleRuntime } from './sx-brand';
import { sxSubjectPseudo } from './sx-selectors';

/** One `:not(#\#)` adds (1,0,0) specificity; position n repeats it n times. */
const SPECIFICITY_BUMP = ':not(#\\#)';

/** Stand-in for the class while checking selectors. */
const SELF = '.__sx__';

/**
 * The selector list every rule of a handle starts from: position n is the position
 * class plus n bumps, so a later merge position outranks an earlier one on its own.
 */
function positionSelector(base: string): string {
  const selectors: string[] = [];
  for (let n = 1; n <= SX_DEPTH; n++) {
    selectors.push(`.${positionClass(base, n)}${SPECIFICITY_BUMP.repeat(n)}`);
  }
  return selectors.join(', ');
}

function warnOtherElement(item: string): void {
  devWarnOnce(
    `sx(): \`${item}\` styles another element, so it is ignored. sx overrides can only ` +
      `style the element itself and its pseudo-elements (\`&::before\`); style other ` +
      `elements through their own class.`,
  );
}

/**
 * A copy of `properties` without the selector-list items that style another element,
 * each dropped with a warning. `nested` is the chain of selector keys above `properties`.
 * At-rules recurse; declarations and value objects (responsive, colour mode) are kept.
 */
function restrictToSubject(
  properties: CSSProperties,
  nested: readonly string[] = [],
): CSSProperties {
  const out: Record<string, unknown> = {};
  for (const [prop, value] of Object.entries(properties)) {
    if (value == null) continue;

    if (isNestedSelectorKey(prop)) {
      // Each list item on its own: a bad item is dropped, the rest are kept.
      const kept = splitSelectorList(prop).filter((item) => {
        // A bare item (`span` in `&, span`) is not a nested selector and would
        // otherwise resolve to the element itself.
        const stylesSubject =
          isNestedSelectorKey(item) &&
          sxSubjectPseudo(resolveSelectorChain(SELF, [...nested, item]), SELF) !== null;
        if (!stylesSubject) warnOtherElement(item);
        return stylesSubject;
      });
      const [first] = kept;
      if (first === undefined) continue;
      // Every kept item styles the element, so a nested key below it styles the element
      // or not whichever item it resolves against: one pass on the first item suffices.
      out[kept.join(', ')] = restrictToSubject(value as CSSProperties, [...nested, first]);
      continue;
    }
    if (prop.startsWith('@')) {
      out[prop] = restrictToSubject(value as CSSProperties, nested);
      continue;
    }
    out[prop] = value;
  }
  return out as CSSProperties;
}

function createSxHandle(
  cfg: ClassNamingConfig,
  name: string,
  entry: CSSProperties,
): SxHandleRuntime {
  const base = buildSxClassName(cfg, name, entry);
  const rules = serializeStyle(positionSelector(base), restrictToSubject(entry), {
    breakpoints: cfg.breakpoints,
    colorModes: cfg.colorModes,
  });
  // Always unlayered: unlayered rules beat every layered component rule.
  insertRules(rules);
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
