/**
 * Selector checks and rewrites for `sx()`. An override may style its element, under any
 * condition (`&:hover`, `.dark &`, `[dir=rtl] &`, `&:not(.x)`), and the element's
 * pseudo-elements. It may not style another element (`& > span`, `& span`, `& + p`,
 * `.child`): a handle overrides the element it is passed to, not its children or siblings.
 *
 * Same subject rule as `no-reach-in-selectors` in `@typestyles/eslint-plugin`: the
 * compound after the last top-level combinator must contain the element.
 */

const COMBINATOR_RE = /[\s>+~]/;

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
 * Whether a nested selector resolved against `self` (the element's class) styles the
 * element or one of its pseudo-elements. The element must sit at the top level of the last
 * compound: in `:not(&)` or `.parent:has(&)` the subject is some other element.
 */
export function stylesSubject(selector: string, self: string): boolean {
  return topLevelIndexOf(subjectCompound(selector), self) !== -1;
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

/** Whether a selector item has a nesting `&` outside quotes and `[…]`. */
function hasNesting(item: string): boolean {
  for (let i = 0; i < item.length; i++) {
    const ch = item[i];
    if (ch === '\\') i++;
    else if (ch === '[' || ch === '"' || ch === "'") i = skipGroup(item, i);
    else if (ch === '&') return true;
  }
  return false;
}

/**
 * The element's own compound in a kept selector item: the last compound when the item has
 * an `&` (`#root &`, `.a[data-x="&"] &#x`), otherwise the whole item (`:hover`, `[a]`
 * attach to the element).
 */
function elementCompound(item: string): string {
  if (!hasNesting(item)) return item;
  const parts = splitCompounds(item.trim());
  return parts[parts.length - 1];
}

/**
 * Wrap every compound of a nested selector item before the element's own (`#root` in
 * `#root &`) in `:where()` when it holds an ID, so an ancestor ID adds no specificity and
 * cannot lift a rule past a later merge position. The element's compound and the
 * combinators are unchanged; an item without `&` is the element's own compound, so it is
 * returned as is.
 */
export function wrapIdContexts(item: string): string {
  if (!hasNesting(item)) return item;
  const parts = splitCompounds(item);
  return parts
    .map((part, i) =>
      i % 2 === 0 && i < parts.length - 1 && part !== '' && hasIdSpecificity(part)
        ? `:where(${part})`
        : part,
    )
    .join('');
}

/** Whether the element's own compound of a nested selector item (`&#x`, `&:not(#x)`) has an ID. */
export function hasIdOnElement(item: string): boolean {
  return hasIdSpecificity(elementCompound(item));
}

/**
 * Wrap every `&` of a kept selector item in `:where()` except the element's own: the first
 * `&` at the top level of the last compound. Each `&` stands for the merge position with
 * its ID-level bumps, so a second one (`&&`, `&:is(&)`, `& &`) would count them twice and
 * lift the rule past a later position. `&` inside quotes, `[…]` and `:where(…)` is left
 * alone. Matching is unchanged: `:where(&)` matches what `&` matches.
 */
export function isolateNesting(item: string): string {
  if (!hasNesting(item)) return item;
  const parts = splitCompounds(item);
  const last = parts.length - 1;
  const ownAt = topLevelIndexOf(parts[last], '&');
  return parts
    .map((part, i) => (i % 2 === 0 ? wrapExtraNesting(part, i === last ? ownAt : -1) : part))
    .join('');
}

/** `compound` with each `&` but the one at `keep` wrapped in `:where()`. */
function wrapExtraNesting(compound: string, keep: number): string {
  let out = '';
  /** One entry per open `(`: whether it, or a group around it, is `:where(`. */
  const inWhere: boolean[] = [];
  for (let i = 0; i < compound.length; i++) {
    const ch = compound[i];
    if (ch === '\\') {
      out += compound.slice(i, i + 2);
      i++;
    } else if (ch === '[' || ch === '"' || ch === "'") {
      const end = skipGroup(compound, i);
      out += compound.slice(i, end + 1);
      i = end;
    } else if (ch === '(') {
      const where = (inWhere[inWhere.length - 1] ?? false) || /:where$/i.test(out);
      inWhere.push(where);
      out += ch;
    } else if (ch === ')') {
      inWhere.pop();
      out += ch;
    } else if (ch === '&' && i !== keep && !inWhere[inWhere.length - 1]) {
      out += ':where(&)';
    } else {
      out += ch;
    }
  }
  return out;
}

/** Vendor-prefixed pseudos: a browser that does not know one drops the whole selector list. */
const VENDOR_PSEUDO_RE = /::?-(webkit|moz|ms)-/i;

/** Whether a selector item has a vendor-prefixed pseudo (`::-moz-placeholder`, `:-ms-x`). */
export function hasVendorPseudo(item: string): boolean {
  return VENDOR_PSEUDO_RE.test(item);
}
