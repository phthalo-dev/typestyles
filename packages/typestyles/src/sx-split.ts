/**
 * Split the border triads into per-side longhands so they never overlap the side
 * shorthands at the same tier:
 * - physical `borderColor` / `borderWidth` / `borderStyle` (one to four values,
 *   like `margin`) against `borderTop`, ...;
 * - logical `borderBlockColor`, `borderInlineWidth`, ... (one or two values,
 *   start then end) against `borderBlockStart`, `borderInlineEnd`, ...
 *
 * Returns `null` when the value cannot be split safely; the caller keeps the
 * shorthand.
 */

type TriadPart = 'Color' | 'Width' | 'Style';
export type BoxShorthand = `border${'' | 'Block' | 'Inline'}${TriadPart}`;

const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;

const TRIAD_RE = /^border(Block|Inline)?(Color|Width|Style)$/;

/** Whether `sx()` splits `property` into per-side longhands. */
export function isBoxShorthand(property: string): property is BoxShorthand {
  return TRIAD_RE.test(property);
}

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
  const match = TRIAD_RE.exec(property);
  if (!match) return null;
  const axis = match[1];
  const part = match[2];
  let tokens: Array<string | number>;

  if (typeof value === 'number') {
    tokens = [value];
  } else {
    const parts = tokenize(value.trim());
    // A lone var() may hold several values, so it cannot be split.
    if (parts.length === 1 && /^var\(/i.test(parts[0])) return null;
    tokens = parts;
  }

  if (tokens.length === 0 || tokens.length > (axis ? 2 : 4)) return null;
  // `!important` (or `! important`) cannot be repeated per side safely; keep the shorthand.
  if (tokens.some((t) => typeof t === 'string' && t.startsWith('!'))) return null;

  const out: Record<string, string | number> = {};
  if (axis) {
    const [start, end = start] = tokens;
    out[`border${axis}Start${part}`] = start;
    out[`border${axis}End${part}`] = end;
    return out;
  }
  const [top, right = top, bottom = top, left = right] = tokens;
  const values = [top, right, bottom, left];
  SIDES.forEach((side, i) => {
    out[`border${side}${part}`] = values[i];
  });
  return out;
}
