/**
 * Runtime brand for `sx()` override handles. Sheet-free on purpose: `binding.ts`
 * imports it so `mergeProps` / `combine` can recognise handles without pulling
 * in rule emission.
 */

/** Marks an object as an `sx()` handle. `Symbol.for` so separate bundles agree. */
export const SX_BRAND: unique symbol = Symbol.for('typestyles.sx');

/**
 * A frozen map from camelCase property (`::before|width` for a pseudo-element's) to the
 * class names that set it, or `null` for a longhand the handle's shorthand resets.
 */
export type SxHandleRuntime = Readonly<Record<string, string | null>> & {
  readonly [SX_BRAND]: true;
};

export function isSxHandle(value: unknown): value is SxHandleRuntime {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { [SX_BRAND]?: unknown })[SX_BRAND] === true
  );
}
