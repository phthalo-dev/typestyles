/**
 * Whether a style-object key is a nested selector (as opposed to a CSS property,
 * custom property or at-rule).
 *
 * Follows CSS Nesting: a key is a selector when it contains `&` or starts with a
 * character that can never start a property name — `.`, `#`, `[`, `:`, `*`, or a
 * combinator (`>`, `+`, `~`). Custom properties start with `--`, so there is no
 * ambiguity with declarations.
 */
const SELECTOR_START_RE = /^\s*[.#[:*>+~&]/;

export function isNestedSelectorKey(key: string): boolean {
  return key.includes('&') || SELECTOR_START_RE.test(key);
}
