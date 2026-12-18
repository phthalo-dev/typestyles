---
title: Overrides and precedence
description: Override a component's styles from a call site with sx(), with a deterministic winner and typed allowlists
---

A component's styles and a call site's overrides can set the same property. With plain class strings, the winner depends on cascade layer and then on rule order, and rule order depends on import order (or, in `runtime` / `hybrid` mode, on which route loaded first). `sx()` removes that dependence: an override wins over component styles, and overrides merge per property, last one wins. One exception is by design: a logical property beats its physical twin whatever the order (see [Logical beats physical](#logical-beats-physical)).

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

The shorthand table that `sx()` and the merge use is built on first use, so a bundle that imports only `cx` doesn't carry it. `mergeProps` and `combine` import it to fold handles, so any bundle that uses either ships the table code (about 2.2 KB gzipped), even if it never calls `sx()`.

## How an override beats component styles

Override rules are always emitted **unlayered**, even when the instance has `layers`. Normal unlayered declarations beat every layered declaration, so an override wins over a component from any instance, any framework, and any `@layer` order.

Overrides also get an ID-level specificity bump: each rule's class is followed by `:not(#\#)` repeated a number of times. That makes an override beat an unlayered component selector too, as long as that selector has no IDs. So with or without `layers`, and whether the override module loads before or after the component, the override wins.

```css
/* .ts-sx-a1b2 { padding-top: 0 } becomes */
.ts-sx-a1b2:not(#\#):not(#\#):not(#\#) {
  padding-top: 0;
}
```

Overrides from a design-system package and from an app (different `scopeId`, different layer stacks) resolve the same way.

## How overrides resolve against each other

`mergeProps()` and `combine()` fold handles left to right into one map from property to classes. A later handle that sets a property replaces the earlier one. Two exceptions: a logical property beats its physical twin in either order ([below](#logical-beats-physical)), and an `!important` value beats later normal values ([`!important`](#important)).

```ts
const a = sx({ x: { color: 'red', '&:hover': { color: 'darkred' } } }).x;
const b = sx({ y: { color: 'blue' } }).y;

mergeProps(button(), a, b); // only b's color class survives, hover included
```

Conditions are replaced as a group. If an earlier handle set `color` at rest and on hover, a later handle that sets `color` in any form replaces all of it. Within a single handle, authoring order decides between conditions as in plain CSS, so a later `@media` wins over an earlier one and mobile-first responsive objects (`{ base, md, lg }`) work.

Recipe and string classes are never removed by handles. Handles beat them through the cascade.

### Selectors in overrides

An override styles the element that gets the handle, so the merge can key it by property. Nested selectors may add conditions on that element, or target one of its pseudo-elements:

- **Allowed:** pseudo-classes (`&:hover`, `&:focus-visible`, `&:not(.x)`, `&:has(> img)`), attribute selectors (`&[data-on]`, `[data-on]`), ancestor contexts (`.dark &`, `#root &`, `[dir=rtl] &`), at-rules, and pseudo-elements (`&::before`, `&:hover::before`, `&::placeholder`, legacy `&:before`).
- **Not allowed:** selectors that style another element: `& > span`, `& span`, `& + p`, `& ~ p`, a key without `&` that isn't a pseudo-class or attribute selector (`.child`, `> li`), or one where `&` sits only inside a group (`:not(&)`, `.parent:has(&)`, `:is(&) span`). At runtime `sx()` ignores the selector and logs a dev warning; the common cases are also type errors. Style other elements through their own class or their own `sx` prop.

In a selector list each item is checked on its own: in `'&:hover, & span'` the `& span` item is dropped with a warning and `&:hover` is kept. The whole key is still a type error.

StyleX has the same rule for descendants and also keys pseudo-elements separately. It is stricter on conditions: it has no free-form ancestor selectors such as `.dark &`.

Each pseudo-element is its own set of keys. `'&::before': { width }` and `width` never replace each other, and `'&::before': { margin }` clears only the `::before` longhands. Pseudo-classes on the way stay conditions: `'&:hover::before': { color }` replaces an earlier `'&::before': { color }`.

```ts
const o = sx({
  marker: { '&::before': { content: '"•"', width: 8 } },
  wide: { width: 200 },
});

mergeProps(base, o.marker, o.wide); // ::before stays 8px wide, the element is 200px
```

The runtime check is the authoritative one. The type check reads the key text: it ignores everything inside `(…)` and `[…]` (except to notice an `&` there), splits lists on top-level commas, and treats whitespace, `>`, `+` and `~` after the last top-level `&` as a combinator. It doesn't parse quoted strings outside brackets or escaped characters, so an unusual selector can slip through it (and is still ignored at runtime, with a warning) or, rarely, be rejected although the runtime accepts it; use a cast in that case.

### Shorthands and longhands

A handle that sets a shorthand also clears the longhands it covers, so the order you merge in does what you expect:

```ts
const pad = sx({ all: { padding: 16 }, top: { paddingTop: 0 } });

mergeProps(base, pad.all, pad.top); // padding 16, with the top side 0
mergeProps(base, pad.top, pad.all); // padding 16 everywhere (the later shorthand wins)
```

Specificity follows shorthand depth, so a more specific property always beats a broader one that survives the merge:

| Tier | Properties                                                                                                                       | `:not(#\#)` repeats |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1    | Physical shorthands of shorthands: `border`, `margin`, `padding`, `inset`, `font`, `background`                                  | 1                   |
| 2    | Physical shorthands of longhands: `borderTop`, `borderColor`, `gap`                                                              | 2                   |
| 3    | Physical longhands, and any other physical property                                                                              | 3                   |
| 4    | Logical shorthands of shorthands: `borderBlock`, `borderInline`                                                                  | 4                   |
| 5    | Logical shorthands of longhands: `marginBlock`, `paddingInline`, `insetBlock`, `borderBlockStart`                                | 5                   |
| 6    | Logical longhands: `marginBlockStart`, `borderInlineEndColor`, and other logical properties such as `blockSize` and `inlineSize` | 6                   |

A conditional (at-rule) rule repeats the class one more time than the unconditioned rule for the same property.

Physical shorthands cover physical longhands only: `padding` does not clear `paddingBlock`.

### `borderColor`, `borderWidth`, `borderStyle` and their logical twins

These overlap the per-side shorthands (`borderTop`, …) without either covering the other. `sx()` splits them into per-side longhands when it is called, with the same one-to-four-value rule as `margin`:

```ts
sx({ a: { borderColor: 'red blue' } }); // borderTopColor/BottomColor red, Left/Right blue
```

The logical triads (`borderBlockColor`, `borderInlineWidth`, …) overlap `borderBlockStart`, `borderInlineEnd` and the rest in the same way. They take one or two values, start then end:

```ts
sx({ a: { borderInlineColor: 'red blue' } }); // borderInlineStartColor red, borderInlineEndColor blue
```

After the split, a later `borderTop` clears the earlier `borderTopColor`, and a later `borderTopColor` beats an earlier `borderTop`, with no loss.

If a value can't be split per side (a lone `var()` that holds several values, more values than sides, or a value with `!important`), `sx()` keeps it whole and logs a dev warning. A later overlapping key then replaces the earlier one, so the earlier key's other sides are lost. Prefer values `sx()` can split.

`whiteSpace` and `textWrap` overlap the same way (both set `textWrapMode`), and `sx()` does not split them. A later one replaces the earlier one.

### Legacy and vendor aliases

Some properties have a second name. `sx()` keys them by the standard name, so they merge with it last-wins:

| Written                                                                       | Keyed and emitted as                                |
| ----------------------------------------------------------------------------- | --------------------------------------------------- |
| `wordWrap`                                                                    | `overflowWrap`                                      |
| `gridGap`, `gridRowGap`, `gridColumnGap`                                      | `gap`, `rowGap`, `columnGap`                        |
| `WebkitBorderRadius`, `WebkitBorderTopLeftRadius`, …                          | `borderRadius`, `borderTopLeftRadius`, …            |
| `WebkitMask`, `WebkitMaskImage`, `WebkitMaskSize`, … (other `mask` longhands) | keyed as `mask`, `maskImage`, …; emitted as written |

`-webkit-mask*` stays prefixed in the CSS, because unprefixed `mask` needs Chromium 120 or later and `-webkit-mask-composite` takes different values. A prefixed fallback and the standard property can sit in the same entry (`{ WebkitMaskImage: x, maskImage: x }`); both are emitted.

Pseudo-elements work the same way: `&::-webkit-input-placeholder` and `&::-moz-placeholder` merge under `::placeholder` (allowlist key `'::placeholder'`) but are emitted as written.

`pageBreakBefore`, `pageBreakAfter` and `pageBreakInside` are not rewritten, because `break-*` takes different values. They keep their own key, so they don't merge with `breakBefore` and the rest, and `sx()` logs a dev warning. Other vendor-prefixed properties are kept as written.

Allowlists use the standard name too: a `wordWrap` handle fits `Styles<{ overflowWrap?: … }>`.

### Logical beats physical

When overrides set both a physical property and its logical twin (`marginTop` and `marginBlockStart`), the logical one wins regardless of order. Last-wins does not apply to this pair. The merge never deletes across physical and logical, so nothing is lost in RTL or vertical writing modes.

### `!important`

`!important` in an override works as it does in plain CSS: an important declaration beats every normal declaration of that property, whatever the order. It takes the property (and the longhands it covers) out of last-wins:

```ts
const o = sx({ reset: { margin: '0px !important' }, top: { marginTop: 8 } });

mergeProps(base, o.reset, o.top); // margin-top stays 0, as in CSS
```

A later override wins only if it uses `!important` too. `sx()` logs a dev warning for each `!important` value.

Cascade layers flip for important declarations: an `!important` inside a design system's `@layer` beats an unlayered `!important`. Override rules are unlayered, so no `sx` override can beat a layered `!important`.

## The `sx` prop pattern

A component declares which overrides it accepts with `Styles<Allowed>`. A handle fits if every property it sets is in `Allowed` and its literal values fit that property's type. Values stay literal because `sx()` records them (`marginBlock: 0` stays `0`).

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

`StylesWithout<{ color: unknown }>` doesn't block `::before` colour; `StylesWithout<{ '::before': unknown }>` blocks every `::before` override.

Use `StylesWithout<Disallowed>` to block instead of allow:

```ts
import type { StylesWithout } from 'typestyles';

type CardProps = { sx?: StylesWithout<{ display: unknown; position: unknown }> };
```

`Styles` with no argument accepts any handle. `Styles<Record<string, never>>` accepts none. `SxHandle` is the handle type itself.

`cx()` stays strings-only: `cx(handle)` is a type error. Pass handles to `mergeProps()` or `combine()`.

## Limits

- **Component selectors with IDs, and `!important` in component CSS, can still beat an override.** The bump beats classes and pseudo-classes, not IDs.
- **A same-entry longhand beats a conditional shorthand.** In `{ paddingTop: 0, '@media (…)': { padding: 16 } }` the longhand tier wins, so `paddingTop` stays 0 inside the media query.
- **No dynamic values.** `sx()` is module scope only, so it can be extracted. For per-instance values use [`createVar()` and `assignVars()`](/docs/dynamic-styles).
- **No inline objects at the call site.** `sx={{ marginBlock: 0 }}` isn't supported; declare it with `sx()` first.
- **A generic forward doesn't compile.** `<P extends A>(h: SxHandle<P>): Styles<A>` is rejected. Annotate the prop as `Styles<A>` directly.
- **Type errors on rejected handles don't name the property.** TypeScript reports the mismatch against the array arm of `Styles`, so the message reads like `missing the following properties from type 'readonly Styles<…>[]': length, concat, join, …`. To see which property or value is rejected, assign the handle to a variable annotated with `SxHandle` and the same record as the prop, for example `const h: SxHandle<{ marginBlock?: 0 | 8 }> = more.huge;`. That error names the property and the value (`The types of '[SX_PROPS].marginBlock' are incompatible … Type '64' is not assignable to type '0 | 8 | undefined'`).
- **Responsive object values** (`{ base, md }`) work at runtime, but the `CSSProperties` type doesn't accept them yet.

## `override()` vs `sx()`

- [`override()`](/docs/theming-patterns#override-component-internal-vars) is theme-level: it changes a recipe's styles for a theme or context, and goes through the cascade (layers and order) like any other component style.
- `sx()` is call-site: one usage of a component sets a few properties, and always wins.

See also [Style Composition](/docs/compose) and [Cascade layers](/docs/cascade-layers).
