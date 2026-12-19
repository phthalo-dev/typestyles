import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser/context';
import { createTypeStyles } from './create-type-styles';
import { combine, mergeProps } from './binding';
import { registeredNamespaces, resetEmittedClassNameTracking } from './registry';
import { resetBindingDevWarnings } from './cx';
import { flushSync, reset } from './sheet';

const RED = 'rgb(255, 0, 0)';
const GREEN = 'rgb(0, 128, 0)';
const BLUE = 'rgb(0, 0, 255)';

const LAYERS = {
  order: ['tokens', 'components'],
  token: 'tokens',
  style: 'components',
} as const;

function mount(className: string): HTMLElement {
  const el = document.createElement('div');
  el.className = className;
  document.body.append(el);
  return el;
}

function cs(className: string): CSSStyleDeclaration {
  flushSync();
  return getComputedStyle(mount(className));
}

/** An instance with a `base` class at plain class specificity (margin: 5px), below every handle. */
function withBase() {
  const ts = createTypeStyles({ scopeId: 'app' });
  const base = ts.style('base', { margin: 5 });
  const vrl = ts.style('vrl', { writingMode: 'vertical-rl' });
  const rtl = ts.style('rtl', { direction: 'rtl' });
  return { ts, base, vrl, rtl };
}

beforeEach(() => {
  reset();
  registeredNamespaces.clear();
  resetEmittedClassNameTracking();
  resetBindingDevWarnings();
});
afterEach(() => {
  reset();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('sx() override cascade in Chromium', () => {
  it('beats a layered recipe', () => {
    const ts = createTypeStyles({ scopeId: 'app', layers: LAYERS });
    const card = ts.recipe({ name: 'card', styles: { base: { color: 'red' } } });
    const { o } = ts.sx({ o: { color: 'green' } });
    flushSync();
    expect(cs(mergeProps(card(), o).className).color).toBe(GREEN);
    expect(cs(card().className).color).toBe(RED);
  });

  it('beats an unlayered component rule', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const card = ts.style('card', { color: 'red' });
    const { o } = ts.sx({ o: { color: 'green' } });
    expect(cs(mergeProps(card, o).className).color).toBe(GREEN);
  });

  it('still wins when the component registers after sx() (lazy load)', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { o } = ts.sx({ o: { color: 'green' } });
    flushSync();
    const late = ts.style('late', { color: 'red' });
    expect(cs(mergeProps(late, o).className).color).toBe(GREEN);
  });

  it('an app override beats a layered design-system recipe', () => {
    const ds = createTypeStyles({ scopeId: 'ds', layers: LAYERS });
    const app = createTypeStyles({ scopeId: 'app' });
    const button = ds.recipe({ name: 'button', styles: { base: { color: 'red' } } });
    const { o } = app.sx({ o: { color: 'green' } });
    expect(cs(mergeProps(button(), o).className).color).toBe(GREEN);
  });

  it('merge position wins, not stylesheet order', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    // b is inserted first, so stylesheet order would favour a.
    const { b } = ts.sx({ b: { color: 'blue' } });
    const { a } = ts.sx({ a: { color: 'red' } });
    expect(cs(combine(a, b).className).color).toBe(BLUE);
    expect(cs(combine(b, a).className).color).toBe(RED);
  });

  it('handles from two scopes merged in one array: the later one wins', () => {
    const one = createTypeStyles({ scopeId: 'a' }).sx({ o: { color: 'red' } });
    const two = createTypeStyles({ scopeId: 'b' }).sx({ o: { color: 'blue' } });
    expect(cs(mergeProps('', [one.o, two.o]).className).color).toBe(BLUE);
    expect(cs(mergeProps('', [two.o, one.o]).className).color).toBe(RED);
  });

  it('logical then physical: top follows the later handle, bottom keeps the earlier one', () => {
    const { ts, base } = withBase();
    const { blk, top } = ts.sx({ blk: { marginBlock: '0px' }, top: { marginTop: '20px' } });
    const a = cs(mergeProps(base, blk, top).className);
    expect([a.marginTop, a.marginBottom]).toEqual(['20px', '0px']);
    const b = cs(mergeProps(base, top, blk).className);
    expect([b.marginTop, b.marginBottom]).toEqual(['0px', '0px']);
  });

  it('logical vs physical resolves per side in vertical-rl and rtl', () => {
    const { ts, base, vrl, rtl } = withBase();
    const { blk, left, start } = ts.sx({
      blk: { marginBlock: '0px' },
      left: { marginLeft: '20px' },
      start: { marginInlineStart: '30px' },
    });

    // vertical-rl: the block axis is horizontal, block-start is the right side.
    const v = cs(mergeProps(`${base} ${vrl}`, blk, left).className);
    expect([v.marginLeft, v.marginRight, v.marginTop]).toEqual(['20px', '0px', '5px']);
    const v2 = cs(mergeProps(`${base} ${vrl}`, left, blk).className);
    expect([v2.marginLeft, v2.marginRight]).toEqual(['0px', '0px']);

    // rtl: inline-start is the right side, so margin-left does not collide.
    const r = cs(mergeProps(`${base} ${rtl}`, start, left).className);
    expect([r.marginRight, r.marginLeft]).toEqual(['30px', '20px']);
    const r2 = cs(mergeProps(base, left, start).className);
    expect(r2.marginLeft).toBe('30px');
  });

  it('shorthand vs longhand follows merge order', () => {
    const { ts, base } = withBase();
    const { m, mt } = ts.sx({ m: { margin: '0px' }, mt: { marginTop: '8px' } });
    expect(cs(mergeProps(base, m, mt).className).marginTop).toBe('8px');
    expect(cs(mergeProps(base, mt, m).className).marginTop).toBe('0px');
  });

  it('keeps source order inside one handle', () => {
    const { ts, base } = withBase();
    const { one, two } = ts.sx({
      one: { marginBlock: '0px', marginTop: '20px' },
      two: { marginTop: '20px', marginBlock: '0px' },
    });
    expect(cs(mergeProps(base, one).className).marginTop).toBe('20px');
    expect(cs(mergeProps(base, two).className).marginTop).toBe('0px');
  });

  it('an earlier !important beats a later normal value, as in CSS', () => {
    const { ts, base } = withBase();
    const { imp, mt } = ts.sx({ imp: { margin: '0px !important' }, mt: { marginTop: '8px' } });
    expect(cs(mergeProps(base, imp, mt).className).marginTop).toBe('0px');
  });

  it('a later plain handle beats an earlier handle inside @media', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { media, plain } = ts.sx({
      media: { '@media (min-width: 0px)': { color: 'red' } },
      plain: { color: 'green' },
    });
    expect(cs(combine(media, plain).className).color).toBe(GREEN);
    expect(cs(combine(plain, media).className).color).toBe(RED);
  });

  it('works through 4 alternating handles', () => {
    const { ts, base } = withBase();
    const { L1, P1, L2, P2 } = ts.sx({
      L1: { marginBlock: '1px' },
      P1: { marginTop: '2px' },
      L2: { marginBlockStart: '3px' },
      P2: { margin: '4px' },
    });
    expect(cs(mergeProps(base, L1, P1, L2, P2).className).marginTop).toBe('4px');
    const el2 = cs(mergeProps(base, P2, L1, P1, L2).className);
    expect([el2.marginTop, el2.marginBottom, el2.marginLeft]).toEqual(['3px', '1px', '4px']);
  });

  it('a repeated handle moves to its last position', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { a, b } = ts.sx({ a: { color: 'red' }, b: { color: 'green' } });
    expect(cs(combine(a, b, a).className).color).toBe(RED);
  });

  it('5 handles: the latest 4 still apply in order, the first two tie', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ts = createTypeStyles({ scopeId: 'app' });
    const h = ts.sx({
      a: { color: 'red', marginTop: '1px' },
      b: { color: 'blue' },
      c: { marginLeft: '3px' },
      d: { marginRight: '4px' },
      e: { marginBottom: '5px' },
    });
    const s = cs(combine(h.a, h.b, h.c, h.d, h.e).className);
    // a and b share position 1: b is inserted later, so it wins the tie.
    expect([s.color, s.marginTop, s.marginLeft, s.marginRight, s.marginBottom]).toEqual([
      BLUE,
      '1px',
      '3px',
      '4px',
      '5px',
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('a :hover override beats the base :hover colour', async () => {
    const ts = createTypeStyles({ scopeId: 'app', layers: LAYERS });
    const link = ts.style('link', { color: 'black', '&:hover': { color: 'red' } });
    const { o } = ts.sx({ o: { '&:hover': { color: 'green' } } });
    flushSync();
    const plain = mount(link);
    const overridden = mount(mergeProps(link, o).className);
    // Playwright only hovers visible elements.
    plain.textContent = 'plain';
    overridden.textContent = 'overridden';
    expect(getComputedStyle(overridden).color).toBe('rgb(0, 0, 0)');
    await userEvent.hover(plain);
    expect(getComputedStyle(plain).color).toBe(RED);
    await userEvent.hover(overridden);
    expect(getComputedStyle(overridden).color).toBe(GREEN);
  });

  it('responsive values apply at the breakpoint', () => {
    const ts = createTypeStyles({ scopeId: 'app', breakpoints: { md: '1px' } });
    const { r } = ts.sx({ r: { marginBlock: { base: '0px', md: '16px' } } as never });
    expect(window.innerWidth).toBeGreaterThan(1);
    const s = cs(mergeProps('', r).className);
    expect(s.marginTop).toBe('16px');
    expect(s.marginBottom).toBe('16px');
  });

  it('an earlier `#root &` handle does not beat a later plain handle', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    // plain is inserted first, so on a specificity tie the ID handle would win.
    const { plain } = ts.sx({ plain: { color: 'green' } });
    const { id } = ts.sx({ id: { '#root &': { color: 'red' } } });
    flushSync();
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    const el = document.createElement('div');
    root.append(el);
    el.className = combine(id, plain).className;
    expect(getComputedStyle(el).color).toBe(GREEN);
    el.className = combine(plain, id).className;
    expect(getComputedStyle(el).color).toBe(RED);
  });

  it.each(['&&', '&:is(&)', '& &'])(
    'an earlier `%s` handle does not beat a later plain handle',
    (key) => {
      const ts = createTypeStyles({ scopeId: 'app' });
      // plain is inserted first, so on a specificity tie the repeated-& handle would win.
      const { plain } = ts.sx({ plain: { color: 'green' } });
      const { twice } = ts.sx({ twice: { [key]: { color: 'red' } } });
      flushSync();
      const outer = document.createElement('div');
      document.body.append(outer);
      const el = document.createElement('div');
      outer.append(el);
      // `& &` matches only under an ancestor with the same classes.
      outer.className = el.className = combine(twice, plain).className;
      expect(getComputedStyle(el).color).toBe(GREEN);
      outer.className = el.className = combine(plain, twice).className;
      expect(getComputedStyle(el).color).toBe(RED);
    },
  );

  describe('vendor pseudos', () => {
    it('the element colour applies next to a vendor pseudo-element', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const { p } = ts.sx({ p: { color: 'green', '&::-moz-placeholder': { color: 'red' } } });
      expect(cs(mergeProps('', p).className).color).toBe(GREEN);
    });

    it('a vendor item in a list does not drop the other items', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const { p } = ts.sx({ p: { '&, &::-moz-placeholder': { color: 'green' } } });
      expect(cs(mergeProps('', p).className).color).toBe(GREEN);
    });
  });

  describe('pseudo-elements and other elements', () => {
    it('a ::before width and an element width both apply in either order', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const o = ts.sx({
        before: { '&::before': { content: '"a"', display: 'block', width: '10px' } },
        own: { width: '100px' },
      });
      flushSync();
      for (const el of [
        mount(mergeProps('', o.before, o.own).className),
        mount(mergeProps('', o.own, o.before).className),
      ]) {
        expect(getComputedStyle(el, '::before').width).toBe('10px');
        expect(getComputedStyle(el).width).toBe('100px');
      }
    });

    it('`& > span` is ignored, so the child only inherits the element colour', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const ts = createTypeStyles({ scopeId: 'app' });
      const o = ts.sx({ child: { '& > span': { color: 'red' } }, blue: { color: 'blue' } });
      expect(warn).toHaveBeenCalledTimes(1);
      flushSync();
      const el = mount(mergeProps('', o.blue, o.child).className);
      const span = document.createElement('span');
      span.textContent = 'x';
      el.append(span);
      expect(getComputedStyle(el).color).toBe(BLUE);
      expect(getComputedStyle(span).color).toBe(BLUE);
    });

    it('`:not(&)` is ignored, so it never styles other elements', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const ts = createTypeStyles({ scopeId: 'app' });
      const { n } = ts.sx({ n: { ':not(&)': { outlineStyle: 'solid' } } });
      expect(warn).toHaveBeenCalledTimes(1);
      flushSync();
      const other = mount('unrelated');
      mount(mergeProps('', n).className);
      expect(getComputedStyle(other).outlineStyle).toBe('none');
    });
  });
});
