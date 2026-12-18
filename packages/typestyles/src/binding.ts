import type { ComponentAttrsResult } from './types';
import { cx, devWarnOnce, isComponentAttrsResult } from './cx';
import { isSxHandle, type SxHandleRuntime } from './sx-brand';
import { coveredLonghands, isUnsplitOverlap, propertyTier } from './sx-properties';
import { isBoxShorthand } from './sx-split';
import { splitSxKey } from './sx-keys';

export type RecipeInput = string | ComponentAttrsResult;

type ClassNamePart = string | false | null | undefined;
type CombinePart = RecipeInput | false | null | undefined;

/** An `sx()` handle, a falsy skip, or an array of those (nested arrays allowed). */
export type SxPart = SxHandleRuntime | false | null | undefined | readonly SxPart[];

function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/**
 * May overlap a same-tier key without covering it: an unsplit border triad, or
 * `whiteSpace` / `textWrap`. The fold drops the earlier key of such a pair.
 */
function hasFoldFallback(key: string): boolean {
  const { property } = splitSxKey(key);
  return isBoxShorthand(property) || isUnsplitOverlap(property);
}

/**
 * Whether `a` and `b` are same-tier keys on the same element or pseudo-element that set
 * a common longhand.
 */
function overlapsAtSameTier(a: string, b: string): boolean {
  const ka = splitSxKey(a);
  const kb = splitSxKey(b);
  return (
    ka.pseudo === kb.pseudo &&
    propertyTier(ka.property) === propertyTier(kb.property) &&
    overlaps(coveredLonghands(ka.property), coveredLonghands(kb.property))
  );
}

function overlaps(a: readonly string[], b: readonly string[]): boolean {
  return a.some((x) => b.includes(x));
}

function flattenSx(parts: readonly unknown[], out: SxHandleRuntime[] = []): SxHandleRuntime[] {
  for (const part of parts) {
    if (isList(part)) flattenSx(part, out);
    else if (isSxHandle(part)) out.push(part);
  }
  return out;
}

/** Fold handles left to right: the last handle to set a property wins. */
function foldSx(parts: readonly unknown[]): string[] {
  const map = new Map<string, string>();
  for (const handle of flattenSx(parts)) {
    // The fallback only drops keys from earlier handles.
    const earlier = new Set(map.keys());
    for (const [key, value] of Object.entries(handle)) {
      map.delete(key);
      earlier.delete(key);
      if (value === null) continue;
      if (hasFoldFallback(key) || [...map.keys()].some((k) => hasFoldFallback(k))) {
        for (const existing of [...map.keys()]) {
          if (
            earlier.has(existing) &&
            (hasFoldFallback(key) || hasFoldFallback(existing)) &&
            overlapsAtSameTier(existing, key)
          ) {
            map.delete(existing);
          }
        }
      }
      map.set(key, value);
    }
  }
  return [...new Set(map.values())];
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
