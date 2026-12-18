import { describe, it, expect, beforeEach, vi, afterEach } from 'vite-plus/test';
import { createSxFn } from './sx';
import { isSxHandle } from './sx-brand';
import { createTypeStyles } from './create-type-styles';
import { colorModes } from './color-modes';
import { getRegisteredCss, getRegisteredCssForSourceMap, reset } from './sheet';
import { registeredNamespaces, resetEmittedClassNameTracking } from './registry';
import { resetBindingDevWarnings } from './cx';

const BUMP = ':not(#\\#)';

function sxFor(options: Parameters<typeof createTypeStyles>[0] = {}) {
  const ts = createTypeStyles({ scopeId: 'app', prefix: 'app', ...options });
  return { ts, sx: createSxFn(ts.classNaming) };
}

/** Registered CSS split into one string per top-level rule. */
function cssRules(): string[] {
  return getRegisteredCss()
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/** The class string a handle holds for `prop`; fails the test when absent. */
function classOf(handle: Readonly<Record<string, string | null>>, prop: string): string {
  const value = handle[prop];
  if (typeof value !== 'string') throw new Error(`no class for ${prop}`);
  return value;
}

function at<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) throw new Error(`no item at ${index}`);
  return value;
}

/** Top-level blocks of a stylesheet (`@layer x { ... }` is one block). */
function topLevelBlocks(css: string): string[] {
  const blocks: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) {
      blocks.push(css.slice(start, i + 1).trim());
      start = i + 1;
    } else if (css[i] === ';' && depth === 0) {
      start = i + 1;
    }
  }
  return blocks;
}

function countBumps(text: string): number {
  return text.split(BUMP).length - 1;
}

describe('sx()', () => {
  beforeEach(() => {
    reset();
    registeredNamespaces.clear();
    resetEmittedClassNameTracking();
    resetBindingDevWarnings();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is exposed on createTypeStyles() and returns branded handles', () => {
    const { sx } = createTypeStyles({ scopeId: 'app' });
    const { flush, red } = sx({ flush: { marginBlock: 0 }, red: { color: 'red' } });
    expect(isSxHandle(flush)).toBe(true);
    expect(isSxHandle(red)).toBe(true);
    expect(classOf(flush, 'marginBlock')).toMatch(/-sx-[a-z0-9]+$/);
    expect(getRegisteredCss()).toContain('margin-block: 0');
  });

  it('returns a branded, frozen handle with nulls for covered longhands', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { marginBlock: 0 } });
    expect(isSxHandle(a)).toBe(true);
    expect(Object.isFrozen(a)).toBe(true);
    const stringKeys = Object.entries(a).filter(([, v]) => typeof v === 'string');
    expect(stringKeys).toHaveLength(1);
    expect(at(stringKeys, 0)[0]).toBe('marginBlock');
    expect(a.marginBlock).toMatch(/^app-sx-[a-z0-9]+$/);
    expect(a).toHaveProperty('marginBlockStart', null);
    expect(a).toHaveProperty('marginBlockEnd', null);
    expect(isSxHandle({ marginBlock: 'x' })).toBe(false);
    expect(isSxHandle(null)).toBe(false);
    expect(isSxHandle('app-sx-1')).toBe(false);
  });

  it('groups a property and its conditions under one key and one class', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { color: 'red', '&:hover': { color: 'blue' } } });
    expect(Object.keys(a)).toEqual(['color']);
    const cls = classOf(a, 'color');
    expect(cls.split(' ')).toHaveLength(1);
    const css = getRegisteredCss();
    const base = css.indexOf(`.${cls}${BUMP.repeat(3)} { color: red; }`);
    const hover = css.indexOf(`.${cls}${BUMP.repeat(3)}:hover { color: blue; }`);
    expect(base).toBeGreaterThanOrEqual(0);
    expect(hover).toBeGreaterThan(base);
  });

  it('bumps specificity once per tier', () => {
    const { sx } = sxFor();
    sx({ a: { padding: 8 } });
    let rules = cssRules();
    expect(rules).toHaveLength(1);
    expect(countBumps(at(rules, 0))).toBe(1);
    expect(rules[0]).toContain(':not(#\\#) { padding: 8px; }');

    reset();
    sx({ a: { paddingTop: 8 } });
    rules = cssRules();
    expect(rules).toHaveLength(1);
    expect(countBumps(at(rules, 0))).toBe(3);

    reset();
    sx({ a: { marginBlockStart: 0 } });
    rules = cssRules();
    expect(rules).toHaveLength(1);
    expect(countBumps(at(rules, 0))).toBe(6);
  });

  it('repeats the class once more inside at-rules', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { '@media (min-width: 1px)': { color: 'red' } } });
    const cls = classOf(a, 'color');
    expect(getRegisteredCss()).toContain(
      `@media (min-width: 1px) { .${cls}.${cls}${BUMP.repeat(3)} { color: red; } }`,
    );
  });

  it('emits responsive values base first, then the @media rule', () => {
    const { sx } = sxFor({ breakpoints: { md: '48rem' } });
    const { a } = sx({ a: { marginBlock: { base: 0, md: 16 } } as never });
    const cls = classOf(a, 'marginBlock');
    expect(cls.split(' ')).toHaveLength(1);
    const rules = cssRules();
    expect(rules).toHaveLength(2);
    expect(rules[0]).toBe(`.${cls}${BUMP.repeat(5)} { margin-block: 0; }`);
    expect(rules[1]).toMatch(/^@media /);
    expect(rules[1]).toContain(`.${cls}.${cls}${BUMP.repeat(5)} { margin-block: 16px; }`);
  });

  it('expands colour modes like style()', () => {
    const { ts, sx } = sxFor({ colorModes });
    const props = { color: { light: 'black', dark: 'white' } } as never;
    const ref = ts.style('ref', props);
    const refRules = cssRules().map((r) => r.replaceAll(`.${ref}`, '.X'));
    reset();
    const { a } = sx({ a: props });
    const cls = classOf(a, 'color');
    const sxRules = cssRules().map((r) =>
      r.replaceAll(`.${cls}.${cls}`, '.X').replaceAll(`.${cls}`, '.X').replaceAll(BUMP, ''),
    );
    expect(sxRules).toEqual(refRules);
  });

  it('splits borderColor into per-side longhands', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { borderColor: 'red' } });
    expect(a).not.toHaveProperty('borderColor');
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      expect(a[`border${side}Color`]).toMatch(/^app-sx-/);
    }
    expect(getRegisteredCss()).toContain('border-top-color: red;');
  });

  it('splits a logical triad into start and end longhands', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { borderInlineColor: 'red blue' } });
    expect(a).not.toHaveProperty('borderInlineColor');
    expect(classOf(a, 'borderInlineStartColor')).toMatch(/^app-sx-/);
    expect(classOf(a, 'borderInlineEndColor')).toMatch(/^app-sx-/);
    const css = getRegisteredCss();
    expect(css).toContain('border-inline-start-color: red;');
    expect(css).toContain('border-inline-end-color: blue;');
  });

  it('keeps an unsplittable borderColor and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = sxFor();
    const { a } = sx({ a: { borderColor: 'var(--c)' } });
    expect(a.borderColor).toMatch(/^app-sx-/);
    expect(a).toHaveProperty('borderTopColor', null);
    const borderWarnings = warn.mock.calls.filter((c) => String(c[0]).includes('borderColor'));
    expect(borderWarnings).toHaveLength(1);
  });

  it('never wraps rules in @layer, even with layers configured', () => {
    const { ts, sx } = sxFor({
      layers: { order: ['tokens', 'components'], token: 'tokens', style: 'components' },
    });
    ts.style('card', { color: 'green' });
    const { a } = sx({ a: { color: 'red' } });
    const cls = classOf(a, 'color');
    // Unconsolidated rules: a layered rule would start with `@layer`.
    const raw = getRegisteredCssForSourceMap().rules.map((r) => r.css);
    const sxRules = raw.filter((r) => r.includes(cls));
    expect(sxRules).toHaveLength(1);
    expect(at(sxRules, 0).startsWith(`.${cls}`)).toBe(true);
    // Control: the style() rule in the same instance is layered.
    expect(raw.find((r) => r.includes('.app-card'))).toMatch(/^@layer components \{/);
    // Consolidated output too: the sx rule is its own top-level block, not inside `@layer`.
    const blocks = topLevelBlocks(getRegisteredCss());
    const sxBlocks = blocks.filter((b) => b.includes(cls));
    expect(sxBlocks).toHaveLength(1);
    expect(at(sxBlocks, 0).startsWith(`.${cls}`)).toBe(true);
    expect(blocks.find((b) => b.includes('.app-card'))).toMatch(/^@layer components \{/);
  });

  it('shares classes and rules between identical entries', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = sxFor();
    const entry = { color: 'red', '&:hover': { color: 'blue' }, padding: 4 };
    const first = sx({ a: entry });
    const second = sx({ b: entry });
    expect(second.b).toEqual(first.a);
    const rules = cssRules();
    expect(new Set(rules).size).toBe(rules.length);
    expect(rules).toHaveLength(3);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('gives different classes for different scopeIds', () => {
    const a = createSxFn(createTypeStyles({ scopeId: 'one' }).classNaming);
    const b = createSxFn(createTypeStyles({ scopeId: 'two' }).classNaming);
    expect(a({ x: { color: 'red' } }).x.color).not.toBe(b({ x: { color: 'red' } }).x.color);
  });

  it('does not null logical longhands for a physical shorthand', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { padding: 8 } });
    expect(a).toHaveProperty('paddingTop', null);
    expect(a).not.toHaveProperty('paddingBlock');
    expect(a).not.toHaveProperty('paddingBlockStart');
  });

  it('lets an explicit longhand replace the same side from a split', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { borderColor: 'red', borderTopColor: 'blue' } });
    const top = cssRules().filter((r) => r.includes('border-top-color'));
    expect(top).toHaveLength(1);
    expect(top[0]).toContain('border-top-color: blue;');
    expect(top[0]).toContain(classOf(a, 'borderTopColor'));
  });

  it('dedupes conditions by emitted selector, so `&` replaces the base', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = sxFor();
    const { a } = sx({ a: { color: 'red', '&': { color: 'blue' } } });
    const rules = cssRules().filter((r) => r.includes(classOf(a, 'color')));
    expect(rules).toHaveLength(1);
    expect(at(rules, 0)).toContain('color: blue;');
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once per property and value when a value uses !important', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = sxFor();
    const { a } = sx({ a: { margin: '0px !important', '&:hover': { color: 'red!important' } } });
    sx({ b: { margin: '0px !important' } });
    sx({ c: { margin: '4px' } });
    expect(a.margin).toMatch(/^app-sx-/);
    expect(getRegisteredCss()).toContain('margin: 0px !important;');
    const messages = warn.mock.calls.map((c) => String(c[0]));
    const important = messages.filter((m) => m.includes('!important'));
    expect(important).toHaveLength(2);
    expect(important[0]).toContain('`margin: 0px !important`');
    expect(important[0]).toContain('last-wins');
    expect(important[1]).toContain('`color: red!important`');
  });

  describe('pseudo-elements', () => {
    it('get their own key, separate from the element property', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { width: 10, '&::before': { content: '"x"', width: 20 } } });
      expect(Object.keys(a).sort()).toEqual(['::before|content', '::before|width', 'width']);
      expect(classOf(a, '::before|width')).not.toBe(classOf(a, 'width'));
      const css = getRegisteredCss();
      expect(css).toContain(
        `.${classOf(a, '::before|width')}${BUMP.repeat(3)}::before { width: 20px; }`,
      );
      expect(css).toContain(`.${classOf(a, 'width')}${BUMP.repeat(3)} { width: 10px; }`);
    });

    it('keep pseudo-classes and at-rules on the way as conditions', () => {
      const { sx } = sxFor();
      const { a } = sx({
        a: {
          '&::before': { color: 'red' },
          '&:hover::before': { color: 'blue' },
          '@media (min-width: 1px)': { '&::before': { color: 'green' } },
        },
      });
      expect(Object.keys(a)).toEqual(['::before|color']);
      const cls = classOf(a, '::before|color');
      const css = getRegisteredCss();
      expect(css).toContain(`.${cls}${BUMP.repeat(3)}::before { color: red; }`);
      expect(css).toContain(`.${cls}${BUMP.repeat(3)}:hover::before { color: blue; }`);
      expect(css).toContain(`.${cls}.${cls}${BUMP.repeat(3)}::before { color: green; }`);
    });

    it('normalise legacy single-colon pseudo-elements and split selector lists', () => {
      const { sx } = sxFor();
      const { a } = sx({
        a: { '&:before, &::after': { color: 'red' }, '&:first-line': { color: 'red' } },
      });
      expect(Object.keys(a).sort()).toEqual([
        '::after|color',
        '::before|color',
        '::first-line|color',
      ]);
    });

    it('nests other pseudo-elements, with arguments', () => {
      const { sx } = sxFor();
      const { a } = sx({
        a: {
          '&::placeholder': { color: 'red' },
          '&::part(label)': { color: 'red' },
          '&::before': { '&::marker': { color: 'red' } },
        },
      });
      expect(Object.keys(a).sort()).toEqual([
        '::before::marker|color',
        '::part(label)|color',
        '::placeholder|color',
      ]);
    });

    it.each(['::-webkit-input-placeholder', '::-moz-placeholder'])(
      'keys `%s` as ::placeholder but emits it as written',
      (pseudo) => {
        const { sx } = sxFor();
        const { a } = sx({ a: { [`&${pseudo}`]: { color: 'red' } } });
        expect(Object.keys(a)).toEqual(['::placeholder|color']);
        expect(getRegisteredCss()).toContain(
          `.${classOf(a, '::placeholder|color')}${BUMP.repeat(3)}${pseudo} { color: red; }`,
        );
      },
    );

    it('keeps a vendor placeholder fallback and ::placeholder together under one key', () => {
      const { sx } = sxFor();
      const { a } = sx({
        a: { '&::-webkit-input-placeholder': { color: 'red' }, '&::placeholder': { color: 'red' } },
      });
      expect(Object.keys(a)).toEqual(['::placeholder|color']);
      const rules = cssRules();
      expect(rules).toHaveLength(2);
      expect(at(rules, 0)).toContain('::-webkit-input-placeholder { color: red; }');
      expect(at(rules, 1)).toContain('::placeholder { color: red; }');
    });

    it('null covered longhands under the same pseudo-element only', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { '&::before': { margin: 4 } } });
      expect(a).toHaveProperty('::before|marginTop', null);
      expect(a).not.toHaveProperty('marginTop');
      expect(a).not.toHaveProperty('margin');
    });

    it('split border triads under the pseudo-element key', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { '&::after': { borderColor: 'red' } } });
      expect(classOf(a, '::after|borderTopColor')).toMatch(/^app-sx-/);
      expect(a).not.toHaveProperty('borderTopColor');
      expect(getRegisteredCss()).toContain('::after { border-top-color: red; }');
    });
  });

  describe('selectors that change the subject', () => {
    it.each([
      '& > span',
      '& span',
      '& + p',
      '& ~ p',
      '.child',
      '> span',
      '*',
      ':root',
      '&::before > span',
      '&:not(.a) span',
      ':not(&)',
      ':has(&)',
      '.foo:has(&)',
      ':is(&) span',
      ':where(&) > x',
      '&\tspan',
    ])('ignores `%s` and warns', (key) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { color: 'blue', [key]: { color: 'red', width: 1 } } });
      expect(Object.keys(a)).toEqual(['color']);
      expect(cssRules()).toHaveLength(1);
      expect(getRegisteredCss()).not.toContain('red');
      const messages = warn.mock.calls.map((c) => String(c[0]));
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain(`\`${key}\``);
      expect(messages[0]).toContain('can only style the element itself and its pseudo-elements');
    });

    it.each([
      ['&:hover, & span', '& span', ':hover'],
      ['&, span', 'span', ' { color: red; }'],
      ['.child, &:focus', '.child', ':focus'],
    ])('drops only the bad item of `%s` (`%s`) and warns', (key, bad, kept) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { [key]: { color: 'red' } } });
      expect(Object.keys(a)).toEqual(['color']);
      const rules = cssRules();
      expect(rules).toHaveLength(1);
      expect(at(rules, 0)).toContain(`${BUMP.repeat(3)}${kept}`);
      expect(at(rules, 0)).not.toContain('span');
      const messages = warn.mock.calls.map((c) => String(c[0]));
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain(`\`${bad}\``);
      expect(messages[0]).toContain('can only style the element itself and its pseudo-elements');
    });

    it.each([
      '.dark &',
      '#root &',
      '[dir=rtl] &',
      '&:hover',
      '&:focus-visible',
      '&:not(.x)',
      '&:not(.a .b)',
      '&:has(> img)',
      '&[data-on]',
      '[data-on]',
      ':hover',
      '&.active',
      '.dark &:hover::before',
    ])('keeps `%s`', (key) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { [key]: { color: 'red' } } });
      expect(Object.keys(a)).toHaveLength(1);
      expect(getRegisteredCss()).toContain('color: red;');
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('property aliases', () => {
    it.each([
      ['wordWrap', 'normal', 'overflowWrap', 'overflow-wrap: normal;', 3],
      ['gridGap', '4px', 'gap', 'gap: 4px;', 2],
      ['gridRowGap', '4px', 'rowGap', 'row-gap: 4px;', 3],
      ['gridColumnGap', '4px', 'columnGap', 'column-gap: 4px;', 3],
      ['WebkitBorderRadius', '4px', 'borderRadius', 'border-radius: 4px;', 2],
      [
        'WebkitBorderTopLeftRadius',
        '4px',
        'borderTopLeftRadius',
        'border-top-left-radius: 4px;',
        3,
      ],
    ])('rewrites %s: %s to %s', (alias, value, canonical, declaration, tier) => {
      const { sx } = sxFor();
      const { a } = sx({ a: { [alias]: value } });
      expect(Object.keys(a).filter((k) => a[k] !== null)).toEqual([canonical]);
      const rules = cssRules();
      expect(rules).toHaveLength(1);
      expect(at(rules, 0)).toContain(declaration);
      expect(countBumps(at(rules, 0))).toBe(tier);
    });

    it('nulls the longhands of a rewritten shorthand', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { gridGap: 0, WebkitBorderRadius: 2 } });
      expect(a).toHaveProperty('rowGap', null);
      expect(a).toHaveProperty('columnGap', null);
      expect(a).toHaveProperty('borderTopLeftRadius', null);
    });

    it.each([
      ['WebkitMask', 'none', 'mask', '-webkit-mask: none;', 2],
      ['WebkitMaskImage', 'none', 'maskImage', '-webkit-mask-image: none;', 3],
      ['WebkitMaskSize', 'cover', 'maskSize', '-webkit-mask-size: cover;', 3],
    ])('keeps %s: %s prefixed, keyed as %s', (alias, value, canonical, declaration, tier) => {
      const { sx } = sxFor();
      const { a } = sx({ a: { [alias]: value } });
      expect(Object.keys(a).filter((k) => a[k] !== null)).toEqual([canonical]);
      const rules = cssRules();
      expect(rules).toHaveLength(1);
      expect(at(rules, 0)).toContain(declaration);
      expect(countBumps(at(rules, 0))).toBe(tier);
    });

    it('keeps a prefixed fallback and the standard property together under one key', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { WebkitMaskImage: 'url(a.svg)', maskImage: 'url(a.svg)' } });
      expect(Object.keys(a)).toEqual(['maskImage']);
      const rules = cssRules();
      expect(rules).toHaveLength(2);
      expect(at(rules, 0)).toContain('-webkit-mask-image: url(a.svg);');
      expect(at(rules, 1)).toContain(`.${classOf(a, 'maskImage')}`);
      expect(at(rules, 1)).toContain(' mask-image: url(a.svg);');
    });

    it('does not share a class between the prefixed and standard property', () => {
      const { sx } = sxFor();
      const { a, b } = sx({ a: { WebkitMaskImage: 'none' }, b: { maskImage: 'none' } });
      expect(a.maskImage).not.toBe(b.maskImage);
    });

    it('rewrites aliases under a pseudo-element too', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { '&::before': { wordWrap: 'normal' } } });
      expect(Object.keys(a)).toEqual(['::before|overflowWrap']);
    });

    it('keeps pageBreak* as written and warns once', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { pageBreakBefore: 'always' } });
      sx({ b: { pageBreakBefore: 'always' } });
      expect(Object.keys(a)).toEqual(['pageBreakBefore']);
      expect(getRegisteredCss()).toContain('page-break-before: always;');
      const messages = warn.mock.calls.map((c) => String(c[0]));
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain('`pageBreakBefore`');
      expect(messages[0]).toContain('`breakBefore`');
    });

    it('leaves unknown vendor-prefixed properties alone, without a warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { WebkitTapHighlightColor: 'transparent' } });
      expect(Object.keys(a)).toEqual(['WebkitTapHighlightColor']);
      expect(getRegisteredCss()).toContain('-webkit-tap-highlight-color: transparent;');
      expect(warn).not.toHaveBeenCalled();
    });
  });

  it('does not share a conditional class with an unconditional one', () => {
    const { sx } = sxFor();
    const { a, b } = sx({
      a: { color: 'red' },
      b: { color: 'red', '&:hover': { color: 'blue' } },
    });
    expect(a.color).not.toBe(b.color);
  });
});
