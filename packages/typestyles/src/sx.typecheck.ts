/**
 * Compile-only fixtures for `sx()` handles and the `Styles` / `StylesWithout` prop types.
 * A handle records each property it sets (conditions flattened onto the property) with
 * its literal value, so a component can narrow which overrides it takes.
 */
import { createTypeStyles, cx, mergeProps, combine } from './index';
import type { SxHandle, Styles, StylesWithout } from './index';

const { sx } = createTypeStyles({ scopeId: 'app' });

const s = sx({ flush: { marginBlock: 0 }, red: { color: 'red' }, big: { marginBlock: 32 } });

const ok: Styles<{ marginBlock?: 0 | 8 | 16 }> = s.flush;
const okArr: Styles<{ marginBlock?: 0 | 8 | 16 }> = [s.flush, false, null];
// @ts-expect-error — `color` is not an allowed override
const badKey: Styles<{ marginBlock?: 0 | 8 | 16 }> = s.red;
// @ts-expect-error — 32 is not in the allowed values
const badValue: Styles<{ marginBlock?: 0 | 8 | 16 }> = s.big;
const without: StylesWithout<{ color: unknown }> = s.flush;
// @ts-expect-error — `color` is blocked
const blocked: StylesWithout<{ color: unknown }> = s.red;
// @ts-expect-error — cx() takes class strings, not sx handles
cx(s.flush);
mergeProps('x', s.flush, [s.red, false]);

// A handle with an allowed key plus an extra one is still rejected.
const mixed = sx({ both: { marginBlock: 0, color: 'red' } });
// @ts-expect-error — `color` is extra even though `marginBlock` is allowed
const badMixed: Styles<{ marginBlock?: 0 | 8 | 16 }> = mixed.both;
// @ts-expect-error — one bad handle inside the array fails the array
const badArr: Styles<{ marginBlock?: 0 | 8 | 16 }> = [s.flush, [s.red]];

// Conditions and colour-mode objects flatten onto their property.
const cond = sx({
  hover: { '&:hover': { color: 'blue' } },
  media: { '@media (min-width: 40em)': { marginBlock: 16 } },
  modes: { color: { light: 'black', dark: 'white' } },
});
const hoverOk: Styles<{ color?: string }> = cond.hover;
// @ts-expect-error — `color` under `&:hover` still counts as `color`
const hoverBad: Styles<{ marginBlock?: 0 | 8 | 16 }> = cond.hover;
const mediaOk: Styles<{ marginBlock?: 0 | 8 | 16 }> = cond.media;
const modesOk: Styles<{ color?: 'black' | 'white' }> = cond.modes;
// @ts-expect-error — `white` in the dark mode is not an allowed value
const modesBad: Styles<{ color?: 'black' }> = cond.modes;
// @ts-expect-error — hover `color` is blocked too
const hoverBlocked: StylesWithout<{ color: unknown }> = cond.hover;

// `Styles` with no argument takes any handle; `Record<string, never>` takes none.
const any: Styles = [s.flush, s.red, cond.hover];
// @ts-expect-error — no overrides allowed
const none: Styles<Record<string, never>> = s.flush;

// Handles keep their literal values on the phantom record.
const typed: SxHandle<{ marginBlock: 0 }> = s.flush;
const untyped: SxHandle = s.red;
// @ts-expect-error — a handle of unknown properties does not fit a narrowed prop
const untypedNarrow: Styles<{ marginBlock?: 0 | 8 | 16 }> = untyped;
// @ts-expect-error — a handle of unknown properties might set the blocked `color`
const untypedWithout: StylesWithout<{ color: unknown }> = untyped;
// @ts-expect-error — the recorded value is `0`, not `8`
const wrongTyped: SxHandle<{ marginBlock: 8 }> = s.flush;

// A `Styles` prop flows into mergeProps / combine.
declare const prop: Styles<{ marginBlock?: 0 | 8 | 16 }>;
mergeProps('x', prop);
combine('x', prop, { className: 'y' });
declare const withoutProp: StylesWithout<{ color: unknown }>;
mergeProps('x', withoutProp);
combine('x', withoutProp);
const forwarded: Styles = [prop, withoutProp];

// Pseudo-elements are separate keys: `'::before'` holds the pseudo-element's own record.
const pseudo = sx({
  beforeColor: { '&::before': { color: 'red' } },
  beforeWidth: { '&::before': { width: '10px' } },
  hoverBefore: { '&:hover::before': { color: 'red' } },
  legacyAfter: { '&:after': { color: 'red' } },
  both: { color: 'red', '&::before': { color: 'red', width: '10px' } },
  ctx: { '.dark &::before': { color: 'red' } },
});
// @ts-expect-error — a `::before` colour is not the element's `color`
const pseudoAsOwn: Styles<{ color?: string }> = pseudo.beforeColor;
// @ts-expect-error — `:hover::before` is still `::before`
const hoverPseudoAsOwn: Styles<{ color?: string }> = pseudo.hoverBefore;
const pseudoOk: Styles<{ color?: string; '::before'?: { color?: string } }> = pseudo.beforeColor;
const hoverPseudoOk: Styles<{ '::before'?: { color?: string } }> = pseudo.hoverBefore;
const ctxPseudoOk: Styles<{ '::before'?: { color?: string } }> = pseudo.ctx;
const legacyOk: Styles<{ '::after'?: { color?: string } }> = pseudo.legacyAfter;
// @ts-expect-error — `width` is not allowed on `::before`
const pseudoExtra: Styles<{ '::before'?: { color?: string } }> = pseudo.beforeWidth;
// @ts-expect-error — `width` inside `::before` is extra next to an allowed `color`
const pseudoMixed: Styles<{ color?: string; '::before'?: { color?: string } }> = pseudo.both;
// @ts-expect-error — `::before` is allowed, `::after` is not
const wrongPseudo: Styles<{ '::before'?: { color?: string } }> = pseudo.legacyAfter;
const bothOk: Styles<{ color?: string; '::before'?: { color?: string; width?: string } }> =
  pseudo.both;
// A selector list keys each of its pseudo-elements.
const list = sx({ both: { '&::before, &::after': { content: '""' } } });
const listOk: Styles<{ '::before'?: { content?: string }; '::after'?: { content?: string } }> =
  list.both;
// @ts-expect-error — `::after` from the list is not allowed
const listBad: Styles<{ '::before'?: { content?: string } }> = list.both;
// `StylesWithout` blocks a pseudo-element only when named the same way.
const ownBlockedPseudoOk: StylesWithout<{ color: unknown }> = pseudo.beforeColor;
// @ts-expect-error — the whole `::before` is blocked
const pseudoBlocked: StylesWithout<{ '::before': unknown }> = pseudo.beforeWidth;
const typedPseudo: SxHandle<{ '::before': { color: 'red' } }> = pseudo.beforeColor;

// Aliases are recorded under the standard property, as `sx()` keys them.
const alias = sx({
  wordWrap: { wordWrap: 'normal' },
  gridGap: { gridGap: 8 },
  webkitMask: { WebkitMaskImage: 'none' },
});
const aliasOk: Styles<{ overflowWrap?: 'normal'; gap?: 8; maskImage?: string }> = [
  alias.wordWrap,
  alias.gridGap,
  alias.webkitMask,
];
// @ts-expect-error — `gridGap` is `gap`, which is blocked
const aliasBlocked: StylesWithout<{ gap: unknown }> = alias.gridGap;
// @ts-expect-error — `wordWrap` is recorded as `overflowWrap`
const aliasAsWritten: Styles<{ wordWrap?: string }> = alias.wordWrap;

// Selectors that style another element are rejected.
sx({
  // @ts-expect-error — a child is another element
  child: { '& > span': { color: 'red' } },
});
sx({
  // @ts-expect-error — a descendant is another element
  descendant: { '& span': { color: 'red' } },
});
sx({
  // @ts-expect-error — a sibling is another element
  sibling: { '& + p': { color: 'red' } },
});
sx({
  // @ts-expect-error — a general sibling is another element
  general: { '& ~ p': { color: 'red' } },
});
sx({
  // @ts-expect-error — a key without `&` that is not a pseudo or attribute is a descendant
  bareClass: { '.child': { color: 'red' } },
});
sx({
  // @ts-expect-error — a child of the pseudo-element-free `:not(...)` element is another element
  notThenChild: { '&:not(.a) > span': { color: 'red' } },
});
sx({
  // @ts-expect-error — one bad item fails the whole list
  list: { '&:hover, & span': { color: 'red' } },
});
sx({
  // @ts-expect-error — `&` inside `:not()` styles every other element
  notSelf: { ':not(&)': { color: 'red' } },
});
sx({
  // @ts-expect-error — `&` inside `:has()` styles an ancestor
  hasSelf: { '.foo:has(&)': { color: 'red' } },
});
sx({
  // @ts-expect-error — `&` only inside `:is()`, and the subject is `span`
  isSelf: { ':is(&) span': { color: 'red' } },
});
sx({
  // @ts-expect-error — `&` only inside `:where()`, and the subject is `x`
  whereSelf: { ':where(&) > x': { color: 'red' } },
});
sx({
  // @ts-expect-error — a tab is a descendant combinator too
  tab: { '&\tspan': { color: 'red' } },
});
sx({
  nestedOk: {
    // @ts-expect-error — nested under a condition, still another element
    '&:hover': { '& > span': { color: 'red' } },
  },
});
// Conditions on the element itself are fine.
sx({
  dark: { '.dark &': { color: 'red' } },
  id: { '#root &': { color: 'red' } },
  dir: { '[dir=rtl] &': { color: 'red' } },
  hover: { '&:hover': { color: 'red' } },
  focus: { '&:focus-visible': { color: 'red' } },
  not: { '&:not(.a .b)': { color: 'red' } },
  has: { '&:has(> img)': { color: 'red' } },
  attr: { '&[data-on]': { color: 'red' }, '[data-off]': { color: 'blue' } },
  bare: { ':hover': { color: 'red' } },
  media: { '@media (min-width: 40em)': { '&:hover': { color: 'red' } } },
  pseudoList: { '&::before, &::after': { content: '""' } },
  notList: { '&:not(.a, .b)': { color: 'red' } },
  isList: { '&:is(.a, .b)': { color: 'red' } },
  whereList: { '&:where(.x, .y):hover': { color: 'red' } },
  nestedGroups: { '&:has(:is(.a, .b) > img)': { color: 'red' } },
  attrComma: { '&[data-x="a, b"]': { color: 'red' } },
});
// A legacy single-colon pseudo-element after a pseudo-class is recorded as that one only.
const legacyAfterClass = sx({
  hover: { '&:hover:before': { color: 'red' } },
  not: { '&:not(.x):first-letter': { color: 'red' } },
});
const legacyHoverOk: Styles<{ '::before'?: { color?: string } }> = legacyAfterClass.hover;
const legacyNotOk: Styles<{ '::first-letter'?: { color?: string } }> = legacyAfterClass.not;
// @ts-expect-error — `:hover:before` is `::before`, not `::after`
const legacyWrong: Styles<{ '::after'?: { color?: string } }> = legacyAfterClass.hover;
// Vendor placeholder pseudo-elements are recorded as `::placeholder`, as `sx()` keys them.
const vendorPlaceholder = sx({ a: { '&::-webkit-input-placeholder': { color: 'red' } } });
const vendorPlaceholderOk: Styles<{ '::placeholder'?: { color?: string } }> = vendorPlaceholder.a;
// A comma inside a group does not split the list, so only `::before` is recorded.
const groupedPseudo = sx({ a: { '&:is(.a, .b)::before': { color: 'red' } } });
const groupedPseudoOk: Styles<{ '::before'?: { color?: string } }> = groupedPseudo.a;

export {
  vendorPlaceholderOk,
  legacyHoverOk,
  legacyNotOk,
  legacyWrong,
  groupedPseudoOk,
  aliasOk,
  aliasBlocked,
  aliasAsWritten,
  listOk,
  listBad,
  pseudoAsOwn,
  hoverPseudoAsOwn,
  pseudoOk,
  hoverPseudoOk,
  ctxPseudoOk,
  legacyOk,
  pseudoExtra,
  pseudoMixed,
  wrongPseudo,
  bothOk,
  ownBlockedPseudoOk,
  pseudoBlocked,
  typedPseudo,
};

export {
  ok,
  okArr,
  badKey,
  badValue,
  without,
  blocked,
  badMixed,
  badArr,
  hoverOk,
  hoverBad,
  mediaOk,
  modesOk,
  modesBad,
  hoverBlocked,
  any,
  none,
  typed,
  wrongTyped,
  untypedNarrow,
  untypedWithout,
  forwarded,
};
