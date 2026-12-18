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
