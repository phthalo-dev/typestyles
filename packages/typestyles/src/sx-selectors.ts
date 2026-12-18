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

/**
 * Whether a compound has an ID that adds specificity: a `#` outside quotes, `[…]` and
 * `:where(…)` (`:not(#a)` and `:is(#a)` count).
 */
function hasIdSpecificity(compound: string): boolean {
  for (let i = 0; i < compound.length; i++) {
    const ch = compound[i];
    if (ch === '\\') i++;
    else if (ch === '[' || ch === '"' || ch === "'") i = skipGroup(compound, i);
    else if (ch === '(' && compound.slice(0, i).toLowerCase().endsWith(':where')) {
      i = closeGroup(compound, i);
    } else if (ch === '#') return true;
  }
  return false;
}

/** Index of the end of the `[…]` or quoted string that starts at `start`. */
function skipGroup(text: string, start: number): number {
  if (text[start] === '[') return closeGroup(text, start);
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === text[start]) return i;
  }
  return text.length - 1;
}

/** A selector item split into compounds and the combinators between them, in order. */
function splitCompounds(item: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < item.length; i++) {
    const ch = item[i];
    if (ch === '\\') i++;
    else if (ch === '(' || ch === '[') i = closeGroup(item, i);
    else if (ch === '"' || ch === "'") i = skipGroup(item, i);
    else if (COMBINATOR_RE.test(ch)) {
      let end = i;
      while (end + 1 < item.length && COMBINATOR_RE.test(item[end + 1])) end++;
      parts.push(item.slice(start, i), item.slice(i, end + 1));
      start = end + 1;
      i = end;
    }
  }
  parts.push(item.slice(start));
  return parts;
}

/**
 * The compound holding `&`, or the whole item when it has none (`:hover`, `[a]` attach
 * to the element).
 */
function nestingCompound(item: string): string {
  const compounds = splitCompounds(item.trim());
  return compounds.find((part) => part.includes('&')) ?? item;
}

/**
 * Wrap every compound of a nested selector item that is not the element's own (`#root` in
 * `#root &`) in `:where()` when it holds an ID, so an ancestor ID adds no specificity and
 * cannot lift a rule past a later merge position. The `&` compound and combinators are
 * unchanged; an item without `&` is the element's own compound, so it is returned as is.
 */
export function wrapIdContexts(item: string): string {
  if (!item.includes('&')) return item;
  return splitCompounds(item)
    .map((part, i) =>
      i % 2 === 0 && part !== '' && !part.includes('&') && hasIdSpecificity(part)
        ? `:where(${part})`
        : part,
    )
    .join('');
}

/** Whether the element's own compound of a nested selector item (`&#x`, `&:not(#x)`) has an ID. */
export function hasIdOnElement(item: string): boolean {
  return hasIdSpecificity(nestingCompound(item));
}

/** Vendor-prefixed pseudos: a browser that does not know one drops the whole selector list. */
const VENDOR_PSEUDO_RE = /::?-(webkit|moz|ms)-/i;

/** Whether a selector item has a vendor-prefixed pseudo (`::-moz-placeholder`, `:-ms-x`). */
export function hasVendorPseudo(item: string): boolean {
  return VENDOR_PSEUDO_RE.test(item);
}
