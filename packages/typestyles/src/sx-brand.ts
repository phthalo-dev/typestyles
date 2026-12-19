/**
 * Runtime brand for `sx()` override handles. Sheet-free on purpose: `binding.ts`
 * imports it so `mergeProps` / `combine` can recognise handles without pulling
 * in rule emission.
 */

/** Marks an object as an `sx()` handle. `Symbol.for` so separate bundles agree. */
export const SX_BRAND: unique symbol = Symbol.for('typestyles.sx');

/**
 * Merge positions every handle's rule carries. Fixed, not per instance: handles from
 * different `createTypeStyles` instances and packages merge into the same positions.
 */
export const SX_DEPTH = 4;

/** A frozen handle: the base class of the entry's one rule, which carries every position. */
export type SxHandleRuntime = {
  readonly [SX_BRAND]: true;
  readonly base: string;
};

/** The class that puts a handle at merge position `n` (1..`SX_DEPTH`). */
export function positionClass(base: string, n: number): string {
  return `${base}-${n}`;
}

export function isSxHandle(value: unknown): value is SxHandleRuntime {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { [SX_BRAND]?: unknown })[SX_BRAND] === true
  );
}
