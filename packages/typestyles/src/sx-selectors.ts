/**
 * Selector checks for `sx()`. An override may style its element, under any condition
 * (`&:hover`, `.dark &`, `[dir=rtl] &`, `&:not(.x)`), and the element's pseudo-elements.
 * It may not style another element (`& > span`, `& span`, `& + p`, `.child`): the merge
 * keys by property, so those would fold into the element's own property.
 *
 * Same subject rule as `no-reach-in-selectors` in `@typestyles/eslint-plugin`: the
 * compound after the last top-level combinator must contain the element.
 */

/** Pseudo-elements CSS also accepts with one colon. */
const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);

/**
 * Vendor names of a standard pseudo-element. They key as the standard one, so they merge
 * with it, but the selector is emitted as written.
 */
const PSEUDO_ELEMENT_ALIASES: Readonly<Record<string, string>> = {
  '-webkit-input-placeholder': 'placeholder',
  '-moz-placeholder': 'placeholder',
};

const COMBINATOR_RE = /[\s>+~]/;
const IDENT_RE = /[\w-]/;

/** Index of the `)` or `]` that closes the group opened at `start`, skipping quotes. */
function closeGroup(selector: string, start: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < selector.length; i++) {
    const ch = selector[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(' || ch === '[') {
      depth++;
    } else if (ch === ')' || ch === ']') {
      if (--depth === 0) return i;
    }
  }
  return selector.length - 1;
}

/** The compound after the last top-level combinator: the element a selector styles. */
function subjectCompound(selector: string): string {
  const text = selector.trim();
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(' || ch === '[') i = closeGroup(text, i);
    else if (COMBINATOR_RE.test(ch)) start = i + 1;
  }
  return text.slice(start);
}

/** The pseudo-elements of a compound, in order and normalised (`:before` → `::before`). */
function pseudoElements(compound: string): string {
  let out = '';
  for (let i = 0; i < compound.length; i++) {
    const ch = compound[i];
    if (ch === '(' || ch === '[') {
      i = closeGroup(compound, i);
      continue;
    }
    if (ch !== ':') continue;
    const element = compound[i + 1] === ':';
    let end = i + (element ? 2 : 1);
    while (end < compound.length && IDENT_RE.test(compound[end])) end++;
    const name = compound.slice(i + (element ? 2 : 1), end).toLowerCase();
    let args = '';
    if (compound[end] === '(') {
      const close = closeGroup(compound, end);
      args = compound.slice(end, close + 1);
      end = close + 1;
    }
    if (element || LEGACY_PSEUDO_ELEMENTS.has(name)) {
      const standard = Object.prototype.hasOwnProperty.call(PSEUDO_ELEMENT_ALIASES, name)
        ? PSEUDO_ELEMENT_ALIASES[name]
        : name;
      out += `::${standard}${args}`;
    }
    i = end - 1;
  }
  return out;
}

/** Index of `self` outside any `(…)` or `[…]` in `compound`, or -1. */
function topLevelIndexOf(compound: string, self: string): number {
  for (let i = 0; i < compound.length; i++) {
    const ch = compound[i];
    if (ch === '(' || ch === '[') i = closeGroup(compound, i);
    else if (compound.startsWith(self, i)) return i;
  }
  return -1;
}

/**
 * For a nested selector resolved against `self` (the element's class): `null` when it
 * styles another element, otherwise its pseudo-element (`''` for the element itself).
 * The element must sit at the top level of the last compound: in `:not(&)` or
 * `.parent:has(&)` the subject is some other element.
 */
export function sxSubjectPseudo(selector: string, self: string): string | null {
  const subject = subjectCompound(selector);
  const at = topLevelIndexOf(subject, self);
  if (at === -1) return null;
  return pseudoElements(subject.slice(at + self.length));
}
