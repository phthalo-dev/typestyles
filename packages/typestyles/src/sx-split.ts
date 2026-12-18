/**
 * Split `borderColor` / `borderWidth` / `borderStyle` into per-side longhands so
 * they never overlap the side shorthands (`borderTop`, ...). Returns `null`
 * when the value cannot be split safely; the caller keeps the shorthand.
 */

type BoxShorthand = 'borderColor' | 'borderWidth' | 'borderStyle';

const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;

/** Split on whitespace outside parentheses and quotes. */
function tokenize(value: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      current += ch;
      if (ch === '\\' && i + 1 < value.length) {
        current += value[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === '(') {
      depth++;
      current += ch;
    } else if (ch === ')') {
      if (depth > 0) depth--;
      current += ch;
    } else if (depth === 0 && /\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

export function splitBoxShorthand(
  property: BoxShorthand,
  value: string | number,
): Record<string, string | number> | null {
  const suffix = property.slice('border'.length);
  let tokens: Array<string | number>;

  if (typeof value === 'number') {
    tokens = [value];
  } else {
    const parts = tokenize(value.trim());
    // A lone var() may hold several values, so it cannot be split.
    if (parts.length === 1 && /^var\(/i.test(parts[0])) return null;
    tokens = parts;
  }

  if (tokens.length === 0 || tokens.length > 4) return null;
  // `!important` (or `! important`) cannot be repeated per side safely; keep the shorthand.
  if (tokens.some((t) => typeof t === 'string' && t.startsWith('!'))) return null;

  const [top, right = top, bottom = top, left = right] = tokens;
  const values = [top, right, bottom, left];
  const out: Record<string, string | number> = {};
  SIDES.forEach((side, i) => {
    out[`border${side}${suffix}`] = values[i];
  });
  return out;
}
