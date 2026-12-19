import type { ComponentAttrsResult } from './types';
import { cx, devWarnOnce, isComponentAttrsResult } from './cx';
import { SX_DEPTH, isSxHandle, positionClass, type SxHandleRuntime } from './sx-brand';

export type RecipeInput = string | ComponentAttrsResult;

type ClassNamePart = string | false | null | undefined;
type CombinePart = RecipeInput | false | null | undefined;

/** An `sx()` handle, a falsy skip, or an array of those (nested arrays allowed). */
export type SxPart = SxHandleRuntime | false | null | undefined | readonly SxPart[];

function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function flattenSx(parts: readonly unknown[], out: SxHandleRuntime[] = []): SxHandleRuntime[] {
  for (const part of parts) {
    if (isList(part)) flattenSx(part, out);
    else if (isSxHandle(part)) {
      if (typeof part.base === 'string') out.push(part);
      else {
        devWarnOnce(
          'sx(): skipped an sx handle with no base class. It comes from another version of ' +
            'typestyles; use handles from one typestyles copy.',
        );
      }
    }
  }
  return out;
}

/**
 * Give each handle its merge position: the n-th (after keeping each handle's last
 * occurrence) gets its `-n` class, so later handles outrank earlier ones. Past `SX_DEPTH`
 * handles, the earliest ones share position 1.
 */
function foldSx(parts: readonly unknown[]): string[] {
  const all = flattenSx(parts).map((h) => h.base);
  const bases = all.filter((base, i) => all.lastIndexOf(base) === i);
  const shared = Math.max(0, bases.length - SX_DEPTH);
  if (shared > 0) {
    devWarnOnce(
      `sx(): more than ${SX_DEPTH} sx handles in one merge; the earliest ones share a position ` +
        'and fall back to stylesheet order.',
    );
  }
  return bases.map((base, i) => positionClass(base, Math.max(1, i + 1 - shared)));
}

/**
 * Merge a recipe result (or plain class string) with optional extra class names,
 * returning a flat props bag suitable for DOM spread.
 */
export function mergeProps(
  result: RecipeInput | SxPart,
  ...classNames: Array<ClassNamePart | SxPart>
): Record<string, string> {
  const sx = foldSx([result, ...classNames]);
  const strings = classNames.filter((p): p is ClassNamePart => !isList(p) && !isSxHandle(p));
  if (typeof result === 'string') {
    return { className: cx(result, ...strings, ...sx) };
  }
  if (!result || isList(result) || isSxHandle(result)) {
    return { className: cx(...strings, ...sx) };
  }
  return { ...result.attrs, className: cx(result.className, ...strings, ...sx) };
}

function isCombineOptions(value: unknown): value is { className?: ClassNamePart } {
  if (
    typeof value !== 'object' ||
    value === null ||
    isList(value) ||
    isSxHandle(value) ||
    isComponentAttrsResult(value)
  ) {
    return false;
  }
  const keys = Object.keys(value);
  return keys.length === 0 || (keys.length === 1 && keys[0] === 'className');
}

function collectCombineParts(
  parts: Array<CombinePart | SxPart>,
  options?: { className?: ClassNamePart },
): Record<string, string> {
  const classNames: string[] = [];
  const mergedAttrs: Record<string, string> = {};
  let partsWithAttrs = 0;

  for (const part of parts) {
    if (!part || isList(part) || isSxHandle(part)) continue;
    if (typeof part === 'string') {
      classNames.push(part);
      continue;
    }

    classNames.push(part.className);
    const attrKeys = Object.keys(part.attrs);
    if (attrKeys.length > 0) partsWithAttrs += 1;
    for (const key of attrKeys) {
      const value = part.attrs[key];
      if (key in mergedAttrs && mergedAttrs[key] !== value) {
        devWarnOnce(
          `combine() "${key}" conflict: "${mergedAttrs[key]}" vs "${value}" — last wins.`,
        );
      }
      mergedAttrs[key] = value;
    }
  }

  if (partsWithAttrs > 1) {
    devWarnOnce(
      'combine() merged attrs from multiple slots — prefer separate elements when attrs differ.',
    );
  }

  return {
    ...mergedAttrs,
    className: cx(...classNames, options?.className, ...foldSx(parts)),
  };
}

/**
 * Merge multiple recipe results onto a single element: union of class names and
 * compatible attribute keys.
 */
export function combine(...parts: Array<CombinePart | SxPart>): Record<string, string>;
export function combine(
  ...args: [...Array<CombinePart | SxPart>, { className?: ClassNamePart }]
): Record<string, string>;
export function combine(
  ...args: (CombinePart | SxPart | { className?: ClassNamePart })[]
): Record<string, string> {
  const last = args[args.length - 1];
  if (args.length > 0 && isCombineOptions(last)) {
    return collectCombineParts(args.slice(0, -1) as Array<CombinePart | SxPart>, last);
  }
  return collectCombineParts(args as Array<CombinePart | SxPart>);
}
