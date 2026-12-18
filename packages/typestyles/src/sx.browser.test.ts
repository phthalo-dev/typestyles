import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser/context';
import { createTypeStyles } from './create-type-styles';
import { combine, mergeProps } from './binding';
import { registeredNamespaces, resetEmittedClassNameTracking } from './registry';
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

beforeEach(() => {
  reset();
  registeredNamespaces.clear();
  resetEmittedClassNameTracking();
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

  it('combine is last-wins per property', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { a, b } = ts.sx({ a: { color: 'red' }, b: { color: 'blue' } });
    expect(cs(combine(a, b).className).color).toBe(BLUE);
    expect(cs(combine(b, a).className).color).toBe(RED);
  });

  it('longhand after shorthand overrides one side only', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { a, b } = ts.sx({ a: { padding: '10px' }, b: { paddingTop: '2px' } });
    const s = cs(combine(a, b).className);
    expect(s.paddingTop).toBe('2px');
    expect(s.paddingLeft).toBe('10px');
    expect(s.paddingBottom).toBe('10px');
  });

  it('shorthand after longhand resets every side', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { a, b } = ts.sx({ a: { paddingTop: '2px' }, b: { padding: '10px' } });
    const s = cs(combine(a, b).className);
    expect(s.paddingTop).toBe('10px');
    expect(s.paddingLeft).toBe('10px');
  });

  it('logical longhand beats physical longhand in either order', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { l, p } = ts.sx({ l: { marginBlockStart: '5px' }, p: { marginTop: '9px' } });
    expect(cs(combine(l, p).className).marginTop).toBe('5px');
    expect(cs(combine(p, l).className).marginTop).toBe('5px');
  });

  it('a logical triad and a logical side are last-wins in either order', () => {
    const ts = createTypeStyles({ scopeId: 'app' });
    const { color, side } = ts.sx({
      color: { borderInlineColor: 'blue' },
      side: { borderInlineStart: '2px solid red' },
    });
    expect(cs(combine(side, color).className).borderInlineStartColor).toBe(BLUE);
    expect(cs(combine(color, side).className).borderInlineStartColor).toBe(RED);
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

  it('an app override beats a layered design-system recipe', () => {
    const ds = createTypeStyles({ scopeId: 'ds', layers: LAYERS });
    const app = createTypeStyles({ scopeId: 'app' });
    const button = ds.recipe({ name: 'button', styles: { base: { color: 'red' } } });
    const { o } = app.sx({ o: { color: 'green' } });
    expect(cs(mergeProps(button(), o).className).color).toBe(GREEN);
  });

  describe('pseudo-elements and other elements (H1)', () => {
    function setup() {
      const ts = createTypeStyles({ scopeId: 'app' });
      return ts.sx({
        before: { '&::before': { content: '"a"', display: 'block', width: '10px' } },
        own: { width: '100px' },
        child: { '& > span': { color: 'red' } },
        blue: { color: 'blue' },
      });
    }

    function mountWithChild(className: string): { el: HTMLElement; span: HTMLElement } {
      flushSync();
      const el = mount(className);
      const span = document.createElement('span');
      span.textContent = 'x';
      el.append(span);
      return { el, span };
    }

    it('A ::before width, then B element width: both keep their width', () => {
      const o = setup();
      flushSync();
      const el = mount(mergeProps('', o.before, o.own).className);
      expect(getComputedStyle(el, '::before').width).toBe('10px');
      expect(getComputedStyle(el).width).toBe('100px');
    });

    it('A element width, then B ::before width: both keep their width', () => {
      const o = setup();
      flushSync();
      const el = mount(mergeProps('', o.own, o.before).className);
      expect(getComputedStyle(el).width).toBe('100px');
      expect(getComputedStyle(el, '::before').width).toBe('10px');
    });

    it('A `& > span` is ignored, so B element colour applies and the child inherits it', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const o = setup();
      const { el, span } = mountWithChild(mergeProps('', o.child, o.blue).className);
      expect(getComputedStyle(el).color).toBe(BLUE);
      expect(getComputedStyle(span).color).toBe(BLUE);
    });

    it('A element colour, then B `& > span`: the element keeps its colour', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const o = setup();
      const { el, span } = mountWithChild(mergeProps('', o.blue, o.child).className);
      expect(getComputedStyle(el).color).toBe(BLUE);
      expect(getComputedStyle(span).color).toBe(BLUE);
    });

    it('`:not(&)` is ignored, so it never styles other elements', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const ts = createTypeStyles({ scopeId: 'app' });
      const { n } = ts.sx({ n: { ':not(&)': { outlineStyle: 'solid' } } });
      flushSync();
      const other = mount('unrelated');
      mount(mergeProps('', n).className);
      expect(getComputedStyle(other).outlineStyle).toBe('none');
    });

    it('a ::before margin shorthand never clears the element margin', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const o = ts.sx({
        top: { marginTop: '8px' },
        pseudo: { '&::before': { content: '""', display: 'block', margin: '3px' } },
      });
      flushSync();
      const el = mount(mergeProps('', o.top, o.pseudo).className);
      expect(getComputedStyle(el).marginTop).toBe('8px');
      expect(getComputedStyle(el, '::before').marginTop).toBe('3px');
    });
  });

  describe('property aliases (M2)', () => {
    it('wordWrap and overflowWrap are last-wins in either insertion order', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      // overflowWrap is inserted first, wordWrap later.
      const early = ts.sx({ anywhere: { overflowWrap: 'anywhere' } });
      const late = ts.sx({ normal: { wordWrap: 'normal' } });
      expect(cs(mergeProps('', late.normal, early.anywhere).className).overflowWrap).toBe(
        'anywhere',
      );
      expect(cs(mergeProps('', early.anywhere, late.normal).className).overflowWrap).toBe('normal');

      reset();
      // Now wordWrap is inserted first.
      const early2 = ts.sx({ normal: { wordWrap: 'normal' } });
      const late2 = ts.sx({ anywhere: { overflowWrap: 'anywhere' } });
      expect(cs(mergeProps('', late2.anywhere, early2.normal).className).overflowWrap).toBe(
        'normal',
      );
      expect(cs(mergeProps('', early2.normal, late2.anywhere).className).overflowWrap).toBe(
        'anywhere',
      );
    });

    it('gridGap and gap are last-wins in either order', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const o = ts.sx({ gridGap: { gridGap: '0px' }, gap: { gap: '16px' } });
      expect(cs(mergeProps('', o.gridGap, o.gap).className).rowGap).toBe('16px');
      expect(cs(mergeProps('', o.gap, o.gridGap).className).rowGap).toBe('0px');
    });

    it('gridRowGap and rowGap are last-wins in either order', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const early = ts.sx({ rowGap: { rowGap: '4px' } });
      const late = ts.sx({ gridRowGap: { gridRowGap: '9px' } });
      expect(cs(mergeProps('', late.gridRowGap, early.rowGap).className).rowGap).toBe('4px');
      expect(cs(mergeProps('', early.rowGap, late.gridRowGap).className).rowGap).toBe('9px');
    });

    it('::-webkit-input-placeholder and ::placeholder are last-wins in either order', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const early = ts.sx({ webkit: { '&::-webkit-input-placeholder': { color: 'blue' } } });
      const late = ts.sx({ std: { '&::placeholder': { color: 'red' } } });
      flushSync();
      const input = (className: string) => {
        const el = document.createElement('input');
        el.placeholder = 'x';
        el.className = className;
        document.body.append(el);
        return getComputedStyle(el, '::placeholder').color;
      };
      expect(input(mergeProps('', late.std, early.webkit).className)).toBe(BLUE);
      expect(input(mergeProps('', early.webkit, late.std).className)).toBe(RED);
    });

    it('a later maskImage beats an earlier WebkitMask', () => {
      const ts = createTypeStyles({ scopeId: 'app' });
      const early = ts.sx({ image: { maskImage: 'linear-gradient(red, red)' } });
      const late = ts.sx({ none: { WebkitMask: 'none' } });
      expect(cs(mergeProps('', late.none, early.image).className).maskImage).toBe(
        'linear-gradient(rgb(255, 0, 0), rgb(255, 0, 0))',
      );
      expect(cs(mergeProps('', early.image, late.none).className).maskImage).toBe('none');
    });
  });
});
