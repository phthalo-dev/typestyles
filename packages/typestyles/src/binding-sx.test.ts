import { describe, it, expect, beforeEach, afterEach, vi } from 'vite-plus/test';
import { createSxFn } from './sx';
import { createTypeStyles } from './create-type-styles';
import { SX_BRAND, type SxHandleRuntime } from './sx-brand';
import { mergeProps, combine } from './binding';
import { reset } from './sheet';
import { registeredNamespaces, resetEmittedClassNameTracking } from './registry';
import { resetBindingDevWarnings } from './cx';

function setup() {
  const ts = createTypeStyles({ scopeId: 'app', prefix: 'app' });
  const make = createSxFn(ts.classNaming);
  let count = 0;
  // A distinct name per call, so handles with the same content still differ.
  const sx = (entry: Parameters<typeof make>[0][string]) =>
    make({ [`h${++count}`]: entry })[`h${count}`] as SxHandleRuntime;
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
    resetBindingDevWarnings();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mergeProps keeps recipe attrs and ends with the handle position class', () => {
    const { ts, sx } = setup();
    const button = ts.recipe({ name: 'btn', styles: { base: { color: 'red' } } });
    const flush = sx({ margin: 0 });
    const result = mergeProps(button(), flush);
    const plain = mergeProps(button());
    expect(result).toEqual({ ...plain, className: expect.stringMatching(/ app-sx-h1-\w+-1$/) });
    expect(classes(result).at(-1)).toBe(`${flush.base}-1`);
  });

  it('gives each handle its merge position', () => {
    const { sx } = setup();
    const a = sx({ color: 'red' });
    const b = sx({ color: 'blue' });
    expect(classes(mergeProps('x', a, b))).toEqual(['x', `${a.base}-1`, `${b.base}-2`]);
    expect(classes(combine(b, a))).toEqual([`${b.base}-1`, `${a.base}-2`]);
  });

  it('keeps the last occurrence of a repeated handle', () => {
    const { sx } = setup();
    const a = sx({ color: 'red' });
    const b = sx({ color: 'blue' });
    expect(classes(combine(a, b, a))).toEqual([`${b.base}-1`, `${a.base}-2`]);
  });

  it('flattens nested arrays and skips falsy values', () => {
    const { sx } = setup();
    const a = sx({ color: 'red' });
    const b = sx({ margin: 0 });
    expect(classes(combine([a, [false, [b]], null]))).toEqual([`${a.base}-1`, `${b.base}-2`]);
    expect(classes(mergeProps('', [a, [false, [b]], null]))).toEqual([
      `${a.base}-1`,
      `${b.base}-2`,
    ]);
  });

  it('4 handles take positions 1..4 without a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = setup();
    const hs = [1, 2, 3, 4].map((n) => sx({ margin: n }));
    expect(classes(combine(...hs))).toEqual(hs.map((h, i) => `${h.base}-${i + 1}`));
    expect(warn).not.toHaveBeenCalled();
  });

  it('5 handles collapse the first two onto position 1 and warn once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = setup();
    const [a, b, c, d, e] = [1, 2, 3, 4, 5].map((n) => sx({ margin: n }));
    expect(classes(combine(a, b, c, d, e))).toEqual([
      `${a.base}-1`,
      `${b.base}-1`,
      `${c.base}-2`,
      `${d.base}-3`,
      `${e.base}-4`,
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('more than 4');
  });

  it('skips a branded object without a string base, with a dev warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = setup();
    const a = sx({ color: 'red' });
    const old = { [SX_BRAND]: true, color: 'x' } as unknown as SxHandleRuntime;
    expect(classes(mergeProps('y', old, a))).toEqual(['y', `${a.base}-1`]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      '[typestyles] sx(): skipped an sx handle with no base class. It comes from another ' +
        'version of typestyles; use handles from one typestyles copy.',
    );
  });

  it('mergeProps mixes strings, falsy values and handles', () => {
    const { sx } = setup();
    const h = sx({ color: 'red' });
    expect(mergeProps('x', false, h, 'y')).toEqual({ className: `x y ${h.base}-1` });
  });

  it('an empty handle is not treated as options', () => {
    const { sx } = setup();
    const h = sx({});
    expect(combine(h)).toEqual({ className: `${h.base}-1` });
  });

  it('string-only calls are unchanged', () => {
    expect(combine('x', { className: 'y' })).toEqual({ className: 'x y' });
    expect(mergeProps('x', 'y')).toEqual({ className: 'x y' });
  });
});
