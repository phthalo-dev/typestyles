---
title: Overrides and precedence
description: Override a component's styles from a call site with sx(), with a deterministic winner and typed allowlists
---

A component's styles and a call site's overrides can set the same property. With plain class strings, the winner depends on cascade layer and then on rule order, and rule order depends on import order (or, in `runtime` / `hybrid` mode, on which route loaded first). `sx()` removes that dependence: an override wins over component styles, and when you merge several overrides, the later one wins. Everything else is decided by CSS: shorthands and longhands, logical and physical properties, and `!important` work as they do in a stylesheet.

## Declare overrides with `sx()`

`sx()` is a member of `createTypeStyles`. Call it at module scope with a record of named style objects. It uses the same style-object syntax as `style()` (nested selectors, at-rules, responsive and colour-mode objects) and returns a handle per name. Nested selectors may only style the element itself and its pseudo-elements; see [Selectors in overrides](#selectors-in-overrides).

```ts
import { createTypeStyles, mergeProps, variant } from 'typestyles';

const { recipe, sx } = createTypeStyles({ scopeId: 'app' });

const button = recipe({
  name: 'button',
  variants: { intent: variant.enum(['primary', 'ghost'], { default: 'primary' }) },
  styles: {
    base: { padding: 12, marginBlock: 8, color: 'white' },
    variants: {
      intent: {
        primary: { backgroundColor: 'royalblue' },
        ghost: { backgroundColor: 'transparent' },
      },
    },
  },
});

const local = sx({
  flush: { marginBlock: 0 },
  emphasis: { color: 'gold', '&:hover': { color: 'orange' } },
});

mergeProps(button(), local.flush);
mergeProps(button(), [local.flush, isActive && local.emphasis]);
```

Handles go to [`mergeProps`](/docs/api-reference#mergepropsresult-classnames) and [`combine`](/docs/api-reference#combineparts), next to the strings and recipe results they already take. A handle can be a single handle, a falsy value, or an array of those (nested arrays are fine). Recipe `data-*` attributes are kept.

`sx()` registers its CSS when it is called, like `style()`, so it is included in SSR and in build extraction. Under the `build` mode, inserting rules is a no-op in the browser, but `sx()` still runs there: each call hashes and serializes its entries to build the handles. The `compile: true` transform rewrites `recipe()` calls only; it does not transform `sx()`.

## What `sx()` emits

Each entry becomes one rule with the entry's declarations, in the order you wrote them. The rule's selector lists four merge positions. Position _n_ is the entry's class with a `-n` suffix, followed by `:not(#\#)` repeated _n_ times:

```css
/* sx({ flush: { marginBlock: 0, color: 'red' } }) */
.ts-sx-flush-1a2b-1:not(#\#),
.ts-sx-flush-1a2b-2:not(#\#):not(#\#),
.ts-sx-flush-1a2b-3:not(#\#):not(#\#):not(#\#),
.ts-sx-flush-1a2b-4:not(#\#):not(#\#):not(#\#):not(#\#) {
  margin-block: 0;
  color: red;
}
```

`:not(#\#)` matches every element and counts as one ID, so each position outranks the one before it. Nested selectors and at-rules (`&:hover`, `@media`, responsive and colour-mode values) get their own rule with the same four positions.

`mergeProps()` and `combine()` give the first handle in a merge its `-1` class, the second its `-2` class, and so on. A handle that appears twice keeps only its last place: `combine(a, b, a)` gives `b` position 1 and `a` position 2.

## How an override beats component styles

Override rules are always emitted **unlayered**, even when the instance has `layers`. Normal unlayered declarations beat every layered declaration, so an override wins over a component from any instance, any framework, and any `@layer` order.

The positions also carry ID-level specificity. Position 1 already beats an unlayered component selector, as long as that selector has no IDs. So with or without `layers`, and whether the override module loads before or after the component, the override wins.

Overrides from a design-system package and from an app (different `scopeId`, different layer stacks) resolve the same way.

## How overrides resolve against each other

A later handle in a merge sits at a higher position, so its rule beats the earlier handle's rule on every property both set. Stylesheet order doesn't matter: it doesn't change the result if the later handle's `sx()` call ran first.

```ts
const a = sx({ x: { color: 'red', '&:hover': { color: 'darkred' } } }).x;
const b = sx({ y: { color: 'blue' } }).y;

mergeProps(button(), a, b); // blue, also on hover
mergeProps(button(), b, a); // red, dark red on hover
```

Recipe and string classes are never removed. Handles beat them through the cascade.

### CSS decides the rest

Handles don't replace each other property by property. Each one is a normal CSS rule, and the later handle's rule is simply the stronger one. Shorthands and longhands, logical and physical properties (in every writing mode and direction), and `!important` follow plain CSS:

```ts
const o = sx({ block: { marginBlock: 0 }, top: { marginTop: 20 } });

mergeProps(base, o.block, o.top); // margin-top 20px, margin-bottom 0
mergeProps(base, o.top, o.block); // margin-top 0, margin-bottom 0
```

In horizontal writing, `marginBlock` sets the top and bottom margins. A later `marginTop` wins for the top side only, and the bottom keeps the earlier value. A later `marginBlock` wins for both. In `vertical-rl`, `marginBlock` sets the left and right margins instead, so the same pair collides on a different side.

The same holds for a shorthand and its longhands (`margin` then `marginTop`), and for `!important`: an earlier `margin: '0px !important'` beats a later `marginTop: 8`, as in CSS. A later handle wins over it only with `!important` of its own.

### Inside one handle

Inside one entry, CSS source order applies. The entry's own declarations come first, in the order written, then its nested rules in the order written, the same order `style()` uses. So `{ marginBlock: 0, marginTop: 20 }` gives a 20px top margin, and `{ marginTop: 20, marginBlock: 0 }` gives 0.

A selector used twice in one entry is emitted twice, in source order. In `{ color: 'blue', '&': { color: 'red' } }` the `&` block comes later, so the colour is red. In `{ paddingTop: 0, '@media (min-width: 40em)': { padding: 16 } }` the media rule comes later, so the top padding is 16 inside the media query. Nested selectors also add their own specificity, so `&:hover` beats the entry's own declarations as it would in a stylesheet.

Mobile-first responsive objects (`{ base, md, lg }`) work, because each breakpoint is emitted after the one before.

### Position outranks conditions

A later handle beats an earlier one whatever conditions the earlier one had. Pseudo-classes, attribute selectors and ancestor classes add class-level specificity, and positions differ at the ID level, so no condition can lift an earlier handle past a later one. The two exceptions are an ID on the element itself (below) and `!important`:

```ts
const o = sx({
  wide: { '@media (min-width: 40em)': { color: 'red' } },
  plain: { color: 'green' },
});

mergeProps(base, o.wide, o.plain); // green at every width
mergeProps(base, o.plain, o.wide); // red from 40em, green below
```

An ID in an ancestor context (`'#root &'`, `'#app .dark &'`) is emitted inside `:where()`, so it adds no specificity and an earlier `#root &` handle still loses to a later plain one. An ID on the element itself (`'&#main'`, `'&:not(#x)'`) is emitted as written and logs a dev warning, because it can make the rule beat a later handle. Use a class or an attribute instead.

A repeated `&` (`'&&'`, `'&:is(&)'`, `'& &'`) would count the position twice, so every `&` after the element's own is emitted inside `:where()`. It matches the same elements and adds no specificity.

### Merges deeper than four handles

Every rule has four positions. A merge of more than four handles gives the earliest handles position 1 together, and the last three keep positions 2 to 4. With five handles, the first two share position 1. Handles that share a position fall back to stylesheet order: where they set the same property, the one whose `sx()` call registered later wins. A dev warning is logged once.

The latest handles still win in order. Only the earliest ones tie.

### Merges stop at the `className` string

Positions are given per merge. Once `mergeProps()` or `combine()` has turned handles into a `className` string, those classes are plain strings: their positions are fixed. Pass that string into another merge and its classes keep the positions they had, so they can tie with or beat the new merge's handles. To keep the order deterministic, pass handles down (for example through an `sx` prop) and merge them once, on the element.

### Selectors in overrides

An override styles the element that gets the handle. Nested selectors may add conditions on that element, or target one of its pseudo-elements:

- **Allowed:** pseudo-classes (`&:hover`, `&:focus-visible`, `&:not(.x)`, `&:has(> img)`), attribute selectors (`&[data-on]`, `[data-on]`), ancestor contexts (`.dark &`, `#root &`, `[dir=rtl] &`), at-rules, and pseudo-elements (`&::before`, `&:hover::before`, `&::placeholder`, legacy `&:before`).
- **Not allowed:** selectors that style another element: `& > span`, `& span`, `& + p`, `& ~ p`, a key without `&` that isn't a pseudo-class or attribute selector (`.child`, `> li`), or one where `&` sits only inside a group (`:not(&)`, `.parent:has(&)`, `:is(&) span`). At runtime `sx()` ignores the selector and logs a dev warning; the common cases are also type errors. Style other elements through their own class or their own `sx` prop.

In a selector list each item is checked on its own: in `'&:hover, & span'` the `& span` item is dropped with a warning and `&:hover` is kept. The whole key is still a type error.

StyleX has the same rule for descendants. It is stricter on conditions: it has no free-form ancestor selectors such as `.dark &`.

A pseudo-element is a different element, so `'&::before': { width }` and `width` never compete. A later `'&:hover::before': { color }` beats an earlier `'&::before': { color }` while the element is hovered; at rest the earlier colour applies.

```ts
const o = sx({
  marker: { '&::before': { content: '"•"', width: 8 } },
  wide: { width: 200 },
});

mergeProps(base, o.marker, o.wide); // ::before stays 8px wide, the element is 200px
```

A browser drops a whole selector list if one item has a vendor pseudo it doesn't know. So a rule whose selector has a vendor-prefixed pseudo (`&::-moz-placeholder`, `&::-webkit-scrollbar`) is emitted once per position instead of as one list, after the entry's other rules.

The runtime check is the authoritative one. The type check reads the key text: it ignores everything inside `(…)` and `[…]` (except to notice an `&` there), splits lists on top-level commas, and treats whitespace, `>`, `+` and `~` after the last top-level `&` as a combinator. It doesn't parse quoted strings outside brackets or escaped characters, so an unusual selector can slip through it (and is still ignored at runtime, with a warning) or, rarely, be rejected although the runtime accepts it; use a cast in that case.

## Beating an override

Sometimes a rule outside the merge has to win over an override. Options, from narrowest to broadest:

- **Add it to the merge.** Declare it with `sx()` and pass it after the handles it should beat.
- **Repeat `:not(#\#)`.** A selector with five or more `:not(#\#)` beats every position, as long as it is unlayered.
- **Use an ID selector.** Position _n_ counts as _n_ IDs. A selector with more IDs beats it; one with as many IDs needs more classes than the override's selector.
- **Use `!important`.** An important declaration beats every normal one, in any position.

`revert-layer` in an override goes back to the value from layered styles. Override rules are unlayered, so it skips unlayered component styles and earlier handles too.

## The `sx` prop pattern

A component declares which overrides it accepts with `Styles<Allowed>`. A handle fits if every property it sets is in `Allowed` and its literal values fit that property's type. Values stay literal because `sx()` records them (`marginBlock: 0` stays `0`). Legacy and vendor aliases are checked under their standard property, so a handle that sets `wordWrap` fits an allowlist with `overflowWrap` (likewise `gridGap` as `gap` and `WebkitMaskImage` as `maskImage`).

```tsx
import { mergeProps, type Styles } from 'typestyles';

type ButtonProps = {
  intent?: 'primary' | 'ghost';
  sx?: Styles<{ marginBlock?: 0 | 8 | 16; color?: string }>;
};

function Button({ intent, sx: overrides }: ButtonProps) {
  return <button {...mergeProps(button({ intent }), overrides)} />;
}

const more = sx({ huge: { marginBlock: 64 } });

<Button sx={local.flush} />; // OK
<Button sx={[local.flush, isActive && local.emphasis]} />; // arrays and falsy values are fine
<Button sx={more.huge} />; // type error: 64 is not an allowed value
```

A value set under a condition counts toward the same property, so `'&:hover': { color }` is checked against `color`.

Pseudo-element properties are separate: `'&::before': { color }` is not `color`. Allow them with a record under the pseudo-element's name:

```ts
type BadgeProps = {
  sx?: Styles<{ color?: string; '::before'?: { content?: string; color?: string } }>;
};
```

`StylesWithout<{ color: unknown }>` doesn't block `::before` colour; `StylesWithout<{ '::before': unknown }>` blocks every `::before` override. `&::-webkit-input-placeholder` and `&::-moz-placeholder` are checked under `'::placeholder'`.

Use `StylesWithout<Disallowed>` to block instead of allow:

```ts
import type { StylesWithout } from 'typestyles';

type CardProps = { sx?: StylesWithout<{ display: unknown; position: unknown }> };
```

`Styles` with no argument accepts any handle. `Styles<Record<string, never>>` accepts none. `SxHandle` is the handle type itself.

`cx()` stays strings-only: `cx(handle)` is a type error. Pass handles to `mergeProps()` or `combine()`.

## Limits

- **Component selectors with IDs, and `!important` in component CSS, can still beat an override.** Position _n_ counts as _n_ IDs, so an unlayered `#app .card` rule already ties position 1 (a layered one loses to every position). An `!important` inside a layer beats any override, even one with `!important`, because layers flip for important declarations.
- **Four positions.** Merges deeper than four handles tie the earliest ones (see [above](#merges-deeper-than-four-handles)).
- **No unsetting.** A later handle can't remove a property an earlier handle set; it can only set another value.
- **No dynamic values.** `sx()` is module scope only, so it can be extracted. For per-instance values use [`createVar()` and `assignVars()`](/docs/dynamic-styles).
- **No inline objects at the call site.** `sx={{ marginBlock: 0 }}` isn't supported; declare it with `sx()` first.
- **A generic forward doesn't compile.** `<P extends A>(h: SxHandle<P>): Styles<A>` is rejected. Annotate the prop as `Styles<A>` directly.
- **Type errors on rejected handles don't name the property.** TypeScript reports the mismatch against the array arm of `Styles`, so the message reads like `missing the following properties from type 'readonly Styles<…>[]': length, concat, join, …`. To see which property or value is rejected, assign the handle to a variable annotated with `SxHandle` and the same record as the prop, for example `const h: SxHandle<{ marginBlock?: 0 | 8 }> = more.huge;`. That error names the property and the value (`The types of '[SX_PROPS].marginBlock' are incompatible … Type '64' is not assignable to type '0 | 8 | undefined'`).
- **Responsive object values** (`{ base, md }`) work at runtime, but the `CSSProperties` type doesn't accept them yet.

## `override()` vs `sx()`

- [`override()`](/docs/theming-patterns#override-component-internal-vars) is theme-level: it changes a recipe's styles for a theme or context, and goes through the cascade (layers and order) like any other component style.
- `sx()` is call-site: one usage of a component sets a few properties, and wins over component styles unless a component rule uses an ID or `!important` (see [Limits](#limits)).

See also [Style Composition](/docs/compose) and [Cascade layers](/docs/cascade-layers).
