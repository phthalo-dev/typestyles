/**
 * Public types for `sx()` override handles. Type-only: the runtime brand lives in
 * `sx-brand.ts`.
 */
import type { SxHandleRuntime } from './sx-brand';
import type { CSSProperties } from './types';

/** Phantom keys: typed on handles, never set at runtime. */
declare const SX_PROPS: unique symbol;
declare const SX_ACCEPTS: unique symbol;

/**
 * One contravariant slot per property: `(v: A[K]) => void` fits `(v: P[K]) => void` iff `P[K]`
 * fits `A[K]`. A pseudo-element key (`'::before'`) holds its own record, checked the same way.
 */
type AcceptSlots<P> = {
  [K in keyof P]-?: K extends `::${string}`
    ? AcceptSlots<NonNullable<P[K]>>
    : (value: P[K]) => void;
};

/**
 * An `sx()` handle: the runtime handle (its base class, from which the merge picks a
 * position class) plus a phantom record `P` of each property it sets and the literal
 * values it sets it to.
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

type Trim<S extends string> = S extends ` ${infer R}`
  ? Trim<R>
  : S extends `${infer R} `
    ? Trim<R>
    : S;

type GroupOpen = '(' | '[';
type GroupClose = ')' | ']';
type Pop<D extends 0[]> = D extends [0, ...infer T extends 0[]] ? T : [];

/**
 * Items of a selector list, split on top-level commas only (`&:is(.a, .b)` is one item).
 * Tail-recursive: `D` is the group depth, `Out` the items so far.
 */
type ListItems<
  S extends string,
  D extends 0[] = [],
  Cur extends string = '',
  Out extends string = never,
> = S extends `${infer C}${infer R}`
  ? C extends ','
    ? D extends []
      ? ListItems<R, D, '', Out | Trim<Cur>>
      : ListItems<R, D, `${Cur}${C}`, Out>
    : C extends GroupOpen
      ? ListItems<R, [...D, 0], `${Cur}${C}`, Out>
      : C extends GroupClose
        ? ListItems<R, Pop<D>, `${Cur}${C}`, Out>
        : ListItems<R, D, `${Cur}${C}`, Out>
  : Out | Trim<Cur>;

type IdentChar =
  | 'a'
  | 'b'
  | 'c'
  | 'd'
  | 'e'
  | 'f'
  | 'g'
  | 'h'
  | 'i'
  | 'j'
  | 'k'
  | 'l'
  | 'm'
  | 'n'
  | 'o'
  | 'p'
  | 'q'
  | 'r'
  | 's'
  | 't'
  | 'u'
  | 'v'
  | 'w'
  | 'x'
  | 'y'
  | 'z'
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '-';

type TakeIdent<S extends string, Acc extends string = ''> = S extends `${infer C}${infer R}`
  ? C extends IdentChar
    ? TakeIdent<R, `${Acc}${C}`>
    : Acc
  : Acc;

/** `name` or `name(args)` at the start of `S`, after a `::`. */
type PseudoName<S extends string> = S extends `${TakeIdent<S>}(${infer Args})${string}`
  ? `${TakeIdent<S>}(${Args})`
  : StandardPseudo<TakeIdent<S>>;

/**
 * Vendor pseudo-elements the types record under the standard name (`::-moz-placeholder`
 * as `::placeholder`), so an allowlist for the standard one covers them. Types only: `sx()`
 * emits the selector as written.
 */
type StandardPseudo<N extends string> = N extends '-webkit-input-placeholder' | '-moz-placeholder'
  ? 'placeholder'
  : N;

type LegacyPseudoElement = 'before' | 'after' | 'first-line' | 'first-letter';

/** The pseudo-elements in one selector item, normalised to `::name` for the type records. */
type ItemPseudo<S extends string> = S extends `${string}::${infer Rest}`
  ? `::${PseudoName<Rest>}${ItemPseudo<Rest>}`
  : LegacyPseudo<S>;

/** A single-colon legacy pseudo-element (`&:hover:before`), checked name by name. */
type LegacyPseudo<S extends string> = [LegacyIn<S>] extends [never] ? '' : LegacyIn<S>;

type LegacyIn<
  S extends string,
  L extends LegacyPseudoElement = LegacyPseudoElement,
> = L extends LegacyPseudoElement
  ? S extends `${string}:${L}` | `${string}:${L}${':' | '['}${string}`
    ? `::${L}`
    : never
  : never;

/**
 * Empty every top-level `(…)` / `[…]` group, nested groups included, so combinators and `&`
 * inside them are ignored; a group that held an `&` becomes `(^)`. Tail-recursive.
 */
type StripGroups<
  S extends string,
  D extends 0[] = [],
  Acc extends string = '',
  Amp extends string = '',
> = S extends `${infer C}${infer R}`
  ? D extends []
    ? StripGroups<R, C extends GroupOpen ? [0] : [], `${Acc}${C}`, ''>
    : C extends GroupOpen
      ? StripGroups<R, [...D, 0], Acc, Amp>
      : C extends GroupClose
        ? D extends [0]
          ? StripGroups<R, [], `${Acc}${Amp}${C}`, ''>
          : StripGroups<R, Pop<D>, Acc, Amp>
        : StripGroups<R, D, Acc, C extends '&' ? '^' : Amp>
  : `${Acc}${Amp}`;

/** What follows the last `&`. */
type AfterLastNesting<S extends string> = S extends `${string}&${infer T}`
  ? AfterLastNesting<T>
  : S;

/** Whether a selector item styles another element (mirrors `stylesSubject` in `sx-selectors.ts`); per item for a union. */
type ItemChangesSubject<S extends string> = S extends string
  ? StripGroups<S> extends `${string}&${string}`
    ? AfterLastNesting<
        StripGroups<S>
      > extends `${string}${' ' | '\t' | '\n' | '>' | '+' | '~'}${string}`
      ? true
      : false
    : StripGroups<S> extends `${string}^${string}`
      ? true // `&` only inside a group (`:not(&)`, `.parent:has(&)`): another element
      : S extends `:${'root' | 'host'}${string}`
        ? true
        : S extends `:${string}` | `[${string}`
          ? false
          : true
  : never;

type ChangesSubject<K extends string> =
  true extends ItemChangesSubject<ListItems<K>> ? true : false;

/**
 * Legacy and vendor names CSS treats as aliases of a standard property (`wordWrap` is
 * `overflowWrap`). Allowlists check them under the standard name, so a handle that sets
 * either name fits `Styles<{ overflowWrap?: … }>`. Types only: `sx()` emits the property
 * as written.
 */
type SxAliases = {
  wordWrap: 'overflowWrap';
  gridGap: 'gap';
  gridRowGap: 'rowGap';
  gridColumnGap: 'columnGap';
  WebkitBorderRadius: 'borderRadius';
  WebkitBorderTopLeftRadius: 'borderTopLeftRadius';
  WebkitBorderTopRightRadius: 'borderTopRightRadius';
  WebkitBorderBottomRightRadius: 'borderBottomRightRadius';
  WebkitBorderBottomLeftRadius: 'borderBottomLeftRadius';
  WebkitMask: 'mask';
  WebkitMaskImage: 'maskImage';
  WebkitMaskRepeat: 'maskRepeat';
  WebkitMaskPosition: 'maskPosition';
  WebkitMaskClip: 'maskClip';
  WebkitMaskOrigin: 'maskOrigin';
  WebkitMaskSize: 'maskSize';
  WebkitMaskComposite: 'maskComposite';
};

type StandardKey<K extends string> = K extends keyof SxAliases ? SxAliases[K] : K;

/** `[key, value]` pairs of an entry: conditions flattened, pseudo-elements kept as `::name|property`. */
type SxPairs<E, Pseudo extends string = ''> = {
  [K in keyof E & string]-?: K extends ConditionKey
    ? E[K] extends object
      ? SxPairs<E[K], K extends `@${string}` ? Pseudo : `${Pseudo}${ItemPseudo<ListItems<K>>}`>
      : never
    : SxPair<Pseudo, StandardKey<K>, SxLeaf<Exclude<E[K], undefined>>>;
}[keyof E & string];

/** One pair per pseudo-element when a selector list names several. */
type SxPair<Pseudo extends string, K extends string, V> = Pseudo extends ''
  ? [K, V]
  : [`${Pseudo}|${K}`, V];

type FromPairs<T extends [string, unknown]> = {
  [K in T[0]]: T extends [K, infer V] ? V : never;
};

type TopKey<K> = K extends `${infer Pseudo}|${string}` ? Pseudo : K;

/** Group `::name|property` keys into a `'::name'` record. */
type NestPseudo<R> = {
  [K in TopKey<keyof R>]: K extends `::${string}`
    ? { [P in keyof R as P extends `${K}|${infer Prop}` ? Prop : never]: R[P] }
    : R[K & keyof R];
};

/**
 * The phantom record of an `sx()` entry: property → union of the literal values it sets.
 * Pseudo-element properties sit in their own record (`{ '::before': { width: '10px' } }`).
 */
export type SxProps<E> = NestPseudo<FromPairs<Extract<SxPairs<E>, [string, unknown]>>>;

/** A style entry passed to `sx()`: the same style-object syntax as `style()`. */
export type SxEntry = CSSProperties;

/** What a rejected `sx()` selector key's value is checked against. */
type SxSelectorError =
  'sx() overrides can only style the element itself and its pseudo-elements (&::before), not other elements';

/** Each selector key that styles another element must be assignable to {@link SxSelectorError}. */
type CheckSelectors<E> = {
  [K in keyof E]: K extends `@${string}`
    ? CheckSelectors<E[K]>
    : K extends ConditionKey
      ? ChangesSubject<K> extends true
        ? SxSelectorError
        : CheckSelectors<E[K]>
      : E[K];
};

/** `sx()`: register override rules and return one typed handle per entry. */
export type SxFn = <const E extends Record<string, SxEntry>>(
  entries: E & { [K in keyof E]: CheckSelectors<E[K]> },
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
