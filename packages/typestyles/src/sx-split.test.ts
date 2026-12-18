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
});
