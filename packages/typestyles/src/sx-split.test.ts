import { describe, it, expect } from 'vite-plus/test';
import { splitBoxShorthand } from './sx-split';

const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;

describe('splitBoxShorthand', () => {
  it('one value fills all sides', () => {
    expect(splitBoxShorthand('borderColor', 'red')).toEqual({
      borderTopColor: 'red',
      borderRightColor: 'red',
      borderBottomColor: 'red',
      borderLeftColor: 'red',
    });
  });

  it('two values: top/bottom, left/right', () => {
    expect(splitBoxShorthand('borderColor', 'red blue')).toEqual({
      borderTopColor: 'red',
      borderRightColor: 'blue',
      borderBottomColor: 'red',
      borderLeftColor: 'blue',
    });
  });

  it('three values: top, left/right, bottom', () => {
    expect(splitBoxShorthand('borderWidth', '1px 2px 3px')).toEqual({
      borderTopWidth: '1px',
      borderRightWidth: '2px',
      borderBottomWidth: '3px',
      borderLeftWidth: '2px',
    });
  });

  it('four values map clockwise', () => {
    expect(splitBoxShorthand('borderStyle', 'solid dashed dotted double')).toEqual({
      borderTopStyle: 'solid',
      borderRightStyle: 'dashed',
      borderBottomStyle: 'dotted',
      borderLeftStyle: 'double',
    });
  });

  it('splits only on top-level whitespace', () => {
    expect(splitBoxShorthand('borderColor', 'rgb(0 0 0) var(--x, 1px 2px)')).toEqual({
      borderTopColor: 'rgb(0 0 0)',
      borderRightColor: 'var(--x, 1px 2px)',
      borderBottomColor: 'rgb(0 0 0)',
      borderLeftColor: 'var(--x, 1px 2px)',
    });
  });

  it('does not split inside quotes', () => {
    const r = splitBoxShorthand('borderColor', '"a b" red');
    expect(r?.borderTopColor).toBe('"a b"');
    expect(r?.borderRightColor).toBe('red');
  });

  it('returns null for a single var()', () => {
    expect(splitBoxShorthand('borderColor', 'var(--colors)')).toBeNull();
  });

  it('returns null for more than four tokens or empty', () => {
    expect(splitBoxShorthand('borderWidth', '1px 2px 3px 4px 5px')).toBeNull();
    expect(splitBoxShorthand('borderWidth', '  ')).toBeNull();
  });

  it('returns null when !important is present', () => {
    expect(splitBoxShorthand('borderColor', 'red !important')).toBeNull();
    expect(splitBoxShorthand('borderWidth', '1px !important')).toBeNull();
    expect(splitBoxShorthand('borderWidth', '1px ! important')).toBeNull();
  });

  it('passes numbers through unchanged', () => {
    const r = splitBoxShorthand('borderWidth', 2);
    for (const s of sides) expect(r?.[`border${s}Width`]).toBe(2);
  });

  describe('logical triads', () => {
    it('one value fills start and end', () => {
      expect(splitBoxShorthand('borderInlineColor', 'blue')).toEqual({
        borderInlineStartColor: 'blue',
        borderInlineEndColor: 'blue',
      });
    });

    it('two values map to start then end', () => {
      expect(splitBoxShorthand('borderBlockWidth', '1px 2px')).toEqual({
        borderBlockStartWidth: '1px',
        borderBlockEndWidth: '2px',
      });
      expect(splitBoxShorthand('borderInlineStyle', 'solid dashed')).toEqual({
        borderInlineStartStyle: 'solid',
        borderInlineEndStyle: 'dashed',
      });
    });

    it('passes numbers through unchanged', () => {
      expect(splitBoxShorthand('borderBlockWidth', 0)).toEqual({
        borderBlockStartWidth: 0,
        borderBlockEndWidth: 0,
      });
    });

    it('returns null for more than two tokens, a single var() or !important', () => {
      expect(splitBoxShorthand('borderInlineColor', 'red green blue')).toBeNull();
      expect(splitBoxShorthand('borderBlockColor', 'var(--c)')).toBeNull();
      expect(splitBoxShorthand('borderInlineWidth', '1px !important')).toBeNull();
    });
  });
});
