import { describe, it, expect, beforeEach } from 'vite-plus/test';
import { createSxFn } from './sx';
import { createTypeStyles } from './create-type-styles';
import type { SxHandleRuntime } from './sx-brand';
import { mergeProps, combine } from './binding';
import { reset } from './sheet';
import { registeredNamespaces, resetEmittedClassNameTracking } from './registry';

function setup() {
  const ts = createTypeStyles({ scopeId: 'app', prefix: 'app' });
  const make = createSxFn(ts.classNaming);
  const sx = (entry: Parameters<typeof make>[0][string]) => make({ h: entry }).h as SxHandleRuntime;
  return { ts, sx };
}

function classes(props: Record<string, string>): string[] {
  return props.className ? props.className.split(' ') : [];
}

describe('sx handles in mergeProps / combine', () => {
  beforeEach(() => {
    reset();
    registeredNamespaces.clear();
    resetEmittedClassNameTracking();
  });

  it('mergeProps keeps recipe attrs and ends with the flush class', () => {
    const { ts, sx } = setup();
    const button = ts.recipe({ name: 'btn', styles: { base: { color: 'red' } } });
    const flush = sx({ margin: 0 });
    const result = mergeProps(button(), flush);
    const plain = mergeProps(button());
    expect(result).toEqual({ ...plain, className: expect.stringMatching(/ app-sx-\w+$/) });
    expect(classes(result).at(-1)).toBe(flush.margin);
  });

  it('last wins for the same property', () => {
    const { sx } = setup();
    const a = sx({ color: 'red' });
    const b = sx({ color: 'blue' });
    expect(classes(combine(a, b))).toEqual([b.color]);
  });

  it('shorthand after longhand drops the longhand', () => {
    const { sx } = setup();
    const a = sx({ paddingTop: '1px' });
    const b = sx({ padding: '2px' });
    expect(classes(combine(a, b))).toEqual([b.padding]);
  });

  it('longhand after shorthand keeps both', () => {
    const { sx } = setup();
    const a = sx({ padding: '2px' });
    const b = sx({ paddingTop: '1px' });
    expect(classes(combine(a, b))).toEqual([a.padding, b.paddingTop]);
  });

  it('conditions are replaced as a group', () => {
    const { sx } = setup();
    const a = sx({ '&:hover': { color: 'red' } });
    const b = sx({ color: 'blue' });
    expect(classes(combine(a, b))).toEqual([b.color]);
  });

  it('flattens arrays and ignores falsy values', () => {
    const { sx } = setup();
    const a = sx({ color: 'red' });
    const b = sx({ margin: 0 });
    expect(combine([a, false, [b, null]])).toEqual(combine(a, b));
  });

  it('unsplit triad fallback drops the overlapping key in either order', () => {
    const { sx } = setup();
    const c = sx({ borderColor: 'var(--c)' });
    const t = sx({ borderTop: '1px solid' });
    expect(classes(combine(c, t))).toEqual([t.borderTop]);
    expect(classes(combine(t, c))).toEqual([c.borderColor]);
  });

  it('a logical triad splits, so it is last-wins against a logical side', () => {
    const { sx } = setup();
    const color = sx({ borderInlineColor: 'blue' });
    const side = sx({ borderInlineStart: '2px solid red' });
    expect(color).not.toHaveProperty('borderInlineColor');
    expect(classes(mergeProps('', side, color))).toEqual([
      side.borderInlineStart,
      color.borderInlineStartColor,
      color.borderInlineEndColor,
    ]);
    expect(classes(mergeProps('', color, side))).toEqual([
      color.borderInlineEndColor,
      side.borderInlineStart,
    ]);
  });

  it('unsplit logical triad fallback drops the overlapping key in either order', () => {
    const { sx } = setup();
    const c = sx({ borderBlockWidth: 'var(--w)' });
    const s = sx({ borderBlockEnd: '1px solid' });
    expect(classes(combine(c, s))).toEqual([s.borderBlockEnd]);
    expect(classes(combine(s, c))).toEqual([c.borderBlockWidth]);
  });

  it('whiteSpace and textWrap overlap, so the later one drops the earlier', () => {
    const { sx } = setup();
    const w = sx({ whiteSpace: 'nowrap' });
    const t = sx({ textWrap: 'balance' });
    expect(classes(combine(w, t))).toEqual([t.textWrap]);
    expect(classes(combine(t, w))).toEqual([w.whiteSpace]);
  });

  it('a later whiteSpace drops an earlier textWrapMode longhand', () => {
    const { sx } = setup();
    const m = sx({ textWrapMode: 'nowrap' });
    const w = sx({ whiteSpace: 'normal' });
    expect(classes(combine(m, w))).toEqual([w.whiteSpace]);
  });

  it('triad keys inside one handle never delete each other', () => {
    const { sx } = setup();
    const a = sx({ borderColor: 'var(--c)', borderTop: '2px solid' });
    const b = sx({ borderTop: '2px solid', borderColor: 'var(--c)' });
    expect(classes(combine(a))).toEqual([a.borderColor, a.borderTop]);
    expect(classes(mergeProps(b))).toEqual([b.borderTop, b.borderColor]);
  });

  it('a pseudo-element property and the element property never replace each other', () => {
    const { sx } = setup();
    const before = sx({ '&::before': { content: '"a"', width: '10px' } });
    const own = sx({ width: '100px' });
    expect(classes(mergeProps('', before, own))).toEqual([
      before['::before|content'],
      before['::before|width'],
      own.width,
    ]);
    expect(classes(mergeProps('', own, before))).toEqual([
      own.width,
      before['::before|content'],
      before['::before|width'],
    ]);
  });

  it('is last-wins per property within a pseudo-element', () => {
    const { sx } = setup();
    const a = sx({ '&::before': { color: 'red' } });
    const b = sx({ '&:hover::before': { color: 'blue' } });
    expect(classes(combine(a, b))).toEqual([b['::before|color']]);
    expect(classes(combine(b, a))).toEqual([a['::before|color']]);
  });

  it('a pseudo-element shorthand nulls its own longhands, never the element ones', () => {
    const { sx } = setup();
    const top = sx({ marginTop: '8px', '&::before': { marginTop: '2px' } });
    const all = sx({ '&::before': { margin: '0px' } });
    expect(classes(combine(top, all))).toEqual([top.marginTop, all['::before|margin']]);
    const later = sx({ '&::before': { marginTop: '1px' } });
    expect(classes(combine(all, later))).toEqual([
      all['::before|margin'],
      later['::before|marginTop'],
    ]);
  });

  it('the unsplit triad fallback stays within one pseudo-element', () => {
    const { sx } = setup();
    const c = sx({ '&::before': { borderColor: 'var(--c)' } });
    const t = sx({ '&::before': { borderTop: '1px solid' } });
    const own = sx({ borderTop: '1px solid' });
    expect(classes(combine(c, t))).toEqual([t['::before|borderTop']]);
    expect(classes(combine(c, own))).toEqual([c['::before|borderColor'], own.borderTop]);
    expect(classes(combine(own, c))).toEqual([own.borderTop, c['::before|borderColor']]);
  });

  it('folds legacy aliases with their standard property (M2)', () => {
    const { sx } = setup();
    const wordWrap = sx({ wordWrap: 'normal' });
    const overflowWrap = sx({ overflowWrap: 'anywhere' });
    expect(classes(combine(wordWrap, overflowWrap))).toEqual([overflowWrap.overflowWrap]);
    expect(classes(combine(overflowWrap, wordWrap))).toEqual([wordWrap.overflowWrap]);

    const gridGap = sx({ gridGap: '0px' });
    const gap = sx({ gap: '16px' });
    const rowGap = sx({ rowGap: '4px' });
    const gridRowGap = sx({ gridRowGap: '9px' });
    expect(classes(combine(gridGap, gap))).toEqual([gap.gap]);
    expect(classes(combine(gap, gridGap))).toEqual([gridGap.gap]);
    expect(classes(combine(gridRowGap, rowGap))).toEqual([rowGap.rowGap]);
    expect(classes(combine(rowGap, gridRowGap))).toEqual([gridRowGap.rowGap]);
    expect(classes(combine(gap, gridRowGap))).toEqual([gap.gap, gridRowGap.rowGap]);
  });

  it('folds -webkit-mask with the standard mask properties', () => {
    const { sx } = setup();
    const webkitMask = sx({ WebkitMask: 'none' });
    const maskImage = sx({ maskImage: 'linear-gradient(red, red)' });
    expect(classes(combine(webkitMask, maskImage))).toEqual([webkitMask.mask, maskImage.maskImage]);
    expect(classes(combine(maskImage, webkitMask))).toEqual([webkitMask.mask]);
  });

  it('folds a vendor placeholder with ::placeholder', () => {
    const { sx } = setup();
    const webkit = sx({ '&::-webkit-input-placeholder': { color: 'blue' } });
    const std = sx({ '&::placeholder': { color: 'red' } });
    expect(classes(combine(webkit, std))).toEqual([std['::placeholder|color']]);
    expect(classes(combine(std, webkit))).toEqual([webkit['::placeholder|color']]);
  });

  it('mergeProps mixes strings, falsy values and handles', () => {
    const { sx } = setup();
    const h = sx({ color: 'red' });
    expect(mergeProps('x', false, h, 'y')).toEqual({ className: `x y ${h.color}` });
  });

  it('an empty handle is not treated as options', () => {
    const { sx } = setup();
    expect(combine(sx({}))).toEqual({ className: '' });
  });

  it('string-only calls are unchanged', () => {
    expect(combine('x', { className: 'y' })).toEqual({ className: 'x y' });
    expect(mergeProps('x', 'y')).toEqual({ className: 'x y' });
  });
});
