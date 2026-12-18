/**
 * Handle keys for `sx()`: a camelCase property, prefixed with its pseudo-element when the
 * declaration styles one (`::before|width`). Sheet-free, so `binding.ts` can read keys
 * without pulling in rule emission.
 */

const SEPARATOR = '|';

/** The handle key for `property` on the element (`pseudo` empty) or on a pseudo-element. */
export function sxKey(pseudo: string, property: string): string {
  return pseudo ? `${pseudo}${SEPARATOR}${property}` : property;
}

/**
 * Split a handle key into its pseudo-element prefix (`''` for the element itself) and its
 * property. Property names never contain `|`, so the last one separates them.
 */
export function splitSxKey(key: string): { pseudo: string; property: string } {
  const at = key.lastIndexOf(SEPARATOR);
  return at === -1
    ? { pseudo: '', property: key }
    : { pseudo: key.slice(0, at), property: key.slice(at + 1) };
}
