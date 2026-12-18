/**
 * Public types for `sx()` override handles. Type-only: the runtime brand lives in
 * `sx-brand.ts`.
 */
import type { SxHandleRuntime } from './sx-brand';
import type { CSSProperties } from './types';

/** Phantom keys: typed on handles, never set at runtime. */
declare const SX_PROPS: unique symbol;
declare const SX_ACCEPTS: unique symbol;

/** One contravariant slot per property: `(v: A[K]) => void` fits `(v: P[K]) => void` iff `P[K]` fits `A[K]`. */
type AcceptSlots<P> = { [K in keyof P]-?: (value: P[K]) => void };

/**
 * An `sx()` handle: the runtime class map plus a phantom record `P` of each property it
 * sets and the literal values it sets it to.
 *
 * `SxHandle` with no argument (or an empty `P`) is any handle: it fits `Styles`, but not a
 * narrowed `Styles<Allowed>` or `StylesWithout<Disallowed>`, since its properties are unknown.
 */
export type SxHandle<P extends object = object> = [keyof P] extends [never]
  ? SxHandleRuntime & {
      readonly [SX_PROPS]: object;
      readonly [SX_ACCEPTS]: (props: never) => void;
    }
  : TypedSxHandle<P>;

/**
 * Two phantoms, typed but never set at runtime:
 * - `[SX_PROPS]` is `P` itself (covariant), which `StylesWithout` checks for blocked keys.
 * - `[SX_ACCEPTS]` takes a slot per property of `P` (contravariant), so a handle only fits
 *   `TypedSxHandle<Allowed>` when every key of `P` is in `Allowed` with a compatible value.
 *   Structural typing alone would let extra properties through.
 *
 * Kept free of conditional types so TypeScript's variance shortcut for this alias stays
 * accurate (a conditional here made it skip the contravariant check).
 */
type TypedSxHandle<P extends object> = SxHandleRuntime & {
  readonly [SX_PROPS]: P;
  readonly [SX_ACCEPTS]: (props: AcceptSlots<P>) => void;
};

/** A style value object (`{ name, var }` token ref) is recorded as its `var(...)` string. */
type RefLike = { readonly var: string };

/** Unwrap responsive (`{ base, md }`) and colour-mode (`{ light, dark }`) objects to their values. */
type SxLeaf<V, Depth extends unknown[] = []> = V extends RefLike
  ? V['var']
  : V extends readonly unknown[]
    ? V
    : V extends object
      ? Depth['length'] extends 2
        ? V
        : SxLeaf<V[keyof V], [...Depth, unknown]>
      : V;

/**
 * A nested selector or at-rule key, matching `isNestedSelectorKey` plus `@`: contains `&`,
 * or starts with a character no property name can start with.
 */
type ConditionKey =
  | `${string}&${string}`
  | `${'@' | '.' | '#' | '[' | ':' | '*' | '>' | '+' | '~'}${string}`;

/** `[property, value]` pairs of an entry, with nested selectors and at-rules flattened. */
type SxPairs<E> = {
  [K in keyof E & string]-?: K extends ConditionKey
    ? E[K] extends object
      ? SxPairs<E[K]>
      : never
    : [K, SxLeaf<Exclude<E[K], undefined>>];
}[keyof E & string];

type FromPairs<T extends [string, unknown]> = {
  [K in T[0]]: T extends [K, infer V] ? V : never;
};

/** The phantom record of an `sx()` entry: property → union of the literal values it sets. */
export type SxProps<E> = FromPairs<Extract<SxPairs<E>, [string, unknown]>>;

/** A style entry passed to `sx()`: the same style-object syntax as `style()`. */
export type SxEntry = CSSProperties;

/** `sx()`: register override rules and return one typed handle per entry. */
export type SxFn = <const E extends Record<string, SxEntry>>(
  entries: E,
) => { readonly [K in keyof E]: SxHandle<SxProps<E[K]>> };

declare const ANY_CSS: unique symbol;
/** Default for {@link Styles}: accept any handle. */
type AnyCSS = { readonly [ANY_CSS]: true };

/**
 * An override prop: an `sx()` handle, a falsy skip, or a readonly array of those (nested
 * arrays allowed). A handle fits when every property it sets is a key of `Allowed` and each
 * value is assignable to `Allowed`'s type for it. Conditions count toward their property.
 * With no argument, any handle fits.
 *
 * @example
 * ```ts
 * type ButtonProps = { sx?: Styles<{ marginBlock?: 0 | 8 | 16; color?: string }> };
 * ```
 */
export type Styles<Allowed extends object = AnyCSS> =
  | ([Allowed] extends [AnyCSS] ? SxHandle : TypedSxHandle<Allowed>)
  | false
  | null
  | undefined
  | readonly Styles<Allowed>[];

/**
 * An override prop that takes any handle except one setting a key of `Disallowed`
 * (in any condition).
 *
 * @example
 * ```ts
 * type CardProps = { sx?: StylesWithout<{ display: unknown; position: unknown }> };
 * ```
 */
export type StylesWithout<Disallowed extends object> =
  | (SxHandleRuntime & {
      readonly [SX_PROPS]: { readonly [K in keyof Disallowed]?: never } & {
        // An index signature keeps this from being a weak type, which would reject
        // handles that share no key with `Disallowed` (exactly the ones to accept).
        readonly [key: string]: unknown;
      };
      // Same as `SxHandle`, so the value can be forwarded to a plain `Styles` prop.
      readonly [SX_ACCEPTS]: (props: never) => void;
    })
  | false
  | null
  | undefined
  | readonly StylesWithout<Disallowed>[];
