import { describe, it, expect, beforeEach, vi, afterEach } from 'vite-plus/test';
import { createSxFn } from './sx';
import { isSxHandle } from './sx-brand';
import { hasIdOnElement, isolateNesting, wrapIdContexts } from './sx-selectors';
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

/** The 4 position selectors of a handle's base, each followed by `suffix`. */
function positions(base: string, suffix = ''): string[] {
  return [1, 2, 3, 4].map((n) => `.${base}-${n}${BUMP.repeat(n)}${suffix}`);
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
    expect(flush.base).toMatch(/-sx-flush-[a-z0-9]+$/);
    expect(getRegisteredCss()).toContain('margin-block: 0');
  });

  it('emits one rule per entry with 4 positions', () => {
    const { sx } = sxFor();
    const { flush } = sx({ flush: { marginBlock: 0, color: 'red' } });
    expect(flush.base).toMatch(/^app-sx-flush-[a-z0-9]+$/);
    const rules = topLevelBlocks(getRegisteredCss());
    expect(rules).toHaveLength(1);
    for (let n = 1; n <= 4; n++) expect(rules[0]).toContain(`.${flush.base}-${n}${BUMP.repeat(n)}`);
    expect(rules[0]).toBe(`${positions(flush.base).join(', ')} { margin-block: 0; color: red; }`);
    expect(countBumps(at(rules, 0))).toBe(1 + 2 + 3 + 4);
  });

  it('different content under the same name gets a different class', () => {
    const one = sxFor().sx({ flush: { color: 'red' } });
    const two = sxFor().sx({ flush: { color: 'blue' } });
    expect(one.flush.base).not.toBe(two.flush.base);
    expect(one.flush.base).toMatch(/^app-sx-flush-/);
    expect(two.flush.base).toMatch(/^app-sx-flush-/);
  });

  it('sanitizes the entry name and drops it in compact mode', () => {
    const { sx } = sxFor();
    expect(sx({ 'Big Flush!': { color: 'red' } })['Big Flush!'].base).toMatch(
      /^app-sx-big-flush-[a-z0-9]+$/,
    );
    const compact = sxFor({ mode: 'compact' }).sx({ flush: { color: 'red' } });
    expect(compact.flush.base).toMatch(/^app-sx-[a-z0-9]+$/);
  });

  it('a nested condition carries all 4 positions', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { color: 'red', '&:hover': { color: 'blue' } } });
    const rules = cssRules();
    expect(rules).toEqual([
      `${positions(a.base).join(', ')} { color: red; }`,
      `${positions(a.base, ':hover').join(', ')} { color: blue; }`,
    ]);
  });

  it('responsive values expand into @media rules with all 4 positions', () => {
    const { sx } = sxFor({ breakpoints: { md: '(min-width: 768px)' } });
    const { a } = sx({ a: { padding: { base: 0, md: 8 } } as never });
    const rules = cssRules();
    expect(rules).toHaveLength(2);
    expect(rules[0]).toBe(`${positions(a.base).join(', ')} { padding: 0; }`);
    expect(rules[1]).toMatch(/^@media /);
    for (const position of positions(a.base)) expect(rules[1]).toContain(position);
    expect(rules[1]).toContain('padding: 8px;');
  });

  it('returns a frozen, branded handle', () => {
    const { sx } = sxFor();
    const { a } = sx({ a: { marginBlock: 0 } });
    expect(isSxHandle(a)).toBe(true);
    expect(Object.isFrozen(a)).toBe(true);
    expect(Object.keys(a)).toEqual(['base']);
    expect(isSxHandle({ base: 'x' })).toBe(false);
    expect(isSxHandle(null)).toBe(false);
    expect(isSxHandle('app-sx-1')).toBe(false);
  });

  it('expands colour modes like style()', () => {
    const { ts, sx } = sxFor({ colorModes });
    const props = { color: { light: 'black', dark: 'white' } } as never;
    const ref = ts.style('ref', props);
    const refRules = cssRules().map((r) => r.replaceAll(`.${ref}`, '.X'));
    reset();
    const { a } = sx({ a: props });
    const list = positions(a.base).join(', ');
    const sxRules = cssRules().map((r) => r.replaceAll(list, '.X'));
    expect(sxRules).toEqual(refRules);
  });

  it('never wraps rules in @layer, even with layers configured', () => {
    const { ts, sx } = sxFor({
      layers: { order: ['tokens', 'components'], token: 'tokens', style: 'components' },
    });
    ts.style('card', { color: 'green' });
    const { a } = sx({ a: { color: 'red' } });
    // Unconsolidated rules: a layered rule would start with `@layer`.
    const raw = getRegisteredCssForSourceMap().rules.map((r) => r.css);
    const sxRules = raw.filter((r) => r.includes(a.base));
    expect(sxRules).toHaveLength(1);
    expect(at(sxRules, 0).startsWith(`.${a.base}-1`)).toBe(true);
    // Control: the style() rule in the same instance is layered.
    expect(raw.find((r) => r.includes('.app-card'))).toMatch(/^@layer components \{/);
    // Consolidated output too: the sx rule is its own top-level block, not inside `@layer`.
    const blocks = topLevelBlocks(getRegisteredCss());
    const sxBlocks = blocks.filter((b) => b.includes(a.base));
    expect(sxBlocks).toHaveLength(1);
    expect(at(sxBlocks, 0).startsWith(`.${a.base}-1`)).toBe(true);
    expect(blocks.find((b) => b.includes('.app-card'))).toMatch(/^@layer components \{/);
  });

  it('re-registering the same entry (HMR) reuses the class and its rules', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = sxFor();
    const entry = { color: 'red', '&:hover': { color: 'blue' }, padding: 4 };
    const first = sx({ a: entry });
    const second = sx({ a: { ...entry } });
    expect(second.a.base).toBe(first.a.base);
    const rules = cssRules();
    expect(rules).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('gives different classes for different scopeIds', () => {
    const a = createSxFn(createTypeStyles({ scopeId: 'one' }).classNaming);
    const b = createSxFn(createTypeStyles({ scopeId: 'two' }).classNaming);
    expect(a({ x: { color: 'red' } }).x.base).not.toBe(b({ x: { color: 'red' } }).x.base);
  });

  it('keeps declarations and nested rules in source order', () => {
    const { sx } = sxFor();
    const { a } = sx({
      a: {
        marginTop: 20,
        '&::before': { content: '"x"' },
        marginBlock: 0,
        '@media (min-width: 1px)': { color: 'red' },
      },
    });
    const rules = cssRules();
    expect(rules[0]).toBe(`${positions(a.base).join(', ')} { margin-top: 20px; margin-block: 0; }`);
    expect(rules[1]).toBe(`${positions(a.base, '::before').join(', ')} { content: "x"; }`);
    expect(rules[2]).toBe(
      `@media (min-width: 1px) { ${positions(a.base).join(', ')} { color: red; } }`,
    );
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
      sx({ a: { color: 'blue', [key]: { color: 'red', width: 1 } } });
      expect(cssRules()).toHaveLength(1);
      expect(getRegisteredCss()).not.toContain('red');
      const messages = warn.mock.calls.map((c) => String(c[0]));
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain(`\`${key}\``);
      expect(messages[0]).toContain('can only style the element itself and its pseudo-elements');
    });

    it('ignores a bad selector inside an at-rule', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      sx({ a: { color: 'blue', '@media (min-width: 1px)': { '& span': { color: 'red' } } } });
      expect(getRegisteredCss()).not.toContain('red');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['&:hover, & span', '& span', ':hover'],
      ['&, span', 'span', ' { color: red; }'],
      ['.child, &:focus', '.child', ':focus'],
    ])('drops only the bad item of `%s` (`%s`) and warns', (key, bad, kept) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { [key]: { color: 'red' } } });
      const rules = cssRules();
      expect(rules).toHaveLength(1);
      expect(at(rules, 0)).toContain(`.${a.base}-4${BUMP.repeat(4)}${kept}`);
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
      '&::before',
      '.dark &:hover::before',
    ])('keeps `%s`', (key) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      sx({ a: { [key]: { color: 'red' } } });
      expect(cssRules()).toHaveLength(1);
      expect(getRegisteredCss()).toContain('color: red;');
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('ID selectors', () => {
    it.each([
      ['#root &', ':where(#root) &'],
      ['#app .dark &', ':where(#app) .dark &'],
      ['#app > .dark &:hover', ':where(#app) > .dark &:hover'],
      ['.x:not(#a) &', ':where(.x:not(#a)) &'],
      ['.dark &', '.dark &'],
      ['[data-x="#a"] &', '[data-x="#a"] &'],
      [':where(#a) &', ':where(#a) &'],
      ['&:hover', '&:hover'],
      ['&#x', '&#x'],
      ['#root[data-a="&"] &', ':where(#root[data-a="&"]) &'],
      ["#a[data-x='&'] .b &", ":where(#a[data-x='&']) .b &"],
    ])('wrapIdContexts(`%s`) is `%s`', (item, expected) => {
      expect(wrapIdContexts(item)).toBe(expected);
    });

    it.each([
      ['#root[data-a="&"] &', false],
      ['&[data-a="#x"]', false],
      ['.a[data-a="&"] &#x', true],
      ['&#x', true],
    ])('hasIdOnElement(`%s`) is %s', (item, expected) => {
      expect(hasIdOnElement(item)).toBe(expected);
    });

    it('emits an ID context inside :where()', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({ a: { '#root &': { color: 'red' } } });
      const list = positions(a.base).map((p) => `:where(#root) ${p}`);
      expect(cssRules()).toEqual([`${list.join(', ')} { color: red; }`]);
      expect(warn).not.toHaveBeenCalled();
    });

    it.each(['&#x', '&:not(#x)', '.dark &#x:hover'])(
      'warns once for an ID on the element (`%s`) and still emits',
      (key) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { sx } = sxFor();
        const { a } = sx({ a: { [key]: { color: 'red' } } });
        expect(getRegisteredCss()).toContain('color: red;');
        expect(getRegisteredCss()).toContain(`.${a.base}-4`);
        const messages = warn.mock.calls.map((c) => String(c[0]));
        expect(messages).toHaveLength(1);
        expect(messages[0]).toContain(`\`${key}\``);
        expect(messages[0]).toContain('ID selector');
      },
    );
  });

  describe('repeated `&`', () => {
    it.each([
      ['&&', '&:where(&)'],
      ['&&&', '&:where(&):where(&)'],
      ['&:is(&)', '&:is(:where(&))'],
      ['&:not(&.x)', '&:not(:where(&).x)'],
      ['&:is(.a, &:hover)', '&:is(.a, :where(&):hover)'],
      ['& &', ':where(&) &'],
      ['&.a &:hover', ':where(&).a &:hover'],
      ['.dark &:hover', '.dark &:hover'],
      ['&:where(&)', '&:where(&)'],
      ['&:where(.a:is(&))', '&:where(.a:is(&))'],
      ['&[data-a="&"]', '&[data-a="&"]'],
      ["&[data-a='&&']:hover", "&[data-a='&&']:hover"],
      ['&[data-a=b]', '&[data-a=b]'],
      [':hover', ':hover'],
      ['&::before', '&::before'],
    ])('isolateNesting(`%s`) is `%s`', (item, expected) => {
      expect(isolateNesting(item)).toBe(expected);
    });

    it.each([
      ['&&', (p: string) => `${p}:where(${p})`],
      ['&:is(&)', (p: string) => `${p}:is(:where(${p}))`],
      ['& &', (p: string) => `:where(${p}) ${p}`],
    ])('emits `%s` with one set of bumps per position', (key, expected) => {
      const { sx } = sxFor();
      const { a } = sx({ a: { [key]: { color: 'red' } } });
      expect(cssRules()).toEqual([`${positions(a.base).map(expected).join(', ')} { color: red; }`]);
    });

    it('isolates a repeated `&` in a nested key', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { '&:hover': { '&&': { color: 'red' } } } });
      const list = positions(a.base, ':hover').map((p) => `${p}:where(${p})`);
      expect(cssRules()).toEqual([`${list.join(', ')} { color: red; }`]);
    });
  });

  describe('vendor pseudos', () => {
    it('emits a vendor pseudo as one rule per position after the main rules', () => {
      const { sx } = sxFor();
      const { p } = sx({ p: { '&::-moz-placeholder': { color: 'red' }, color: 'blue' } });
      expect(cssRules()).toEqual([
        `${positions(p.base).join(', ')} { color: blue; }`,
        ...positions(p.base, '::-moz-placeholder').map((s) => `${s} { color: red; }`),
      ]);
      for (const rule of cssRules()) {
        if (rule.includes('-moz-')) expect(rule).not.toContain(',');
      }
    });

    it('splits a vendor item out of a mixed list', () => {
      const { sx } = sxFor();
      const { p } = sx({ p: { '&::placeholder, :-ms-input-placeholder': { color: 'red' } } });
      expect(cssRules()).toEqual([
        `${positions(p.base, '::placeholder').join(', ')} { color: red; }`,
        ...positions(p.base, ':-ms-input-placeholder').map((s) => `${s} { color: red; }`),
      ]);
    });

    it('keeps the at-rule and parent selector of a vendor pseudo', () => {
      const { sx } = sxFor();
      const { p } = sx({
        p: { '@media (min-width: 1px)': { '&:hover': { '&::-webkit-scrollbar': { width: 0 } } } },
      });
      expect(cssRules()).toEqual(
        positions(p.base, ':hover::-webkit-scrollbar').map(
          (s) => `@media (min-width: 1px) { ${s} { width: 0; } }`,
        ),
      );
    });
  });

  describe('same selector twice in one entry', () => {
    it('`&` after the declarations wins, as in CSS', () => {
      const { sx } = sxFor();
      const { a } = sx({ a: { color: 'blue', width: 1, '&': { color: 'red' } } });
      const list = positions(a.base).join(', ');
      expect(cssRules()).toEqual([
        `${list} { color: blue; width: 1px; }`,
        `${list} { color: red; }`,
      ]);
    });

    it('`&:hover` and `:hover` are both emitted in source order, also inside an at-rule', () => {
      const { sx } = sxFor();
      const { a } = sx({
        a: {
          '&:hover': { color: 'red' },
          ':hover': { color: 'blue' },
          '@media (min-width: 1px)': { '&:hover': { color: 'red' }, ':hover': { color: 'blue' } },
        },
      });
      const list = positions(a.base, ':hover').join(', ');
      expect(cssRules()).toEqual([
        `${list} { color: red; }`,
        `${list} { color: blue; }`,
        `@media (min-width: 1px) { ${list} { color: red; } }`,
        `@media (min-width: 1px) { ${list} { color: blue; } }`,
      ]);
    });

    it('re-registering an entry with a repeated selector adds no rules', () => {
      const { sx } = sxFor();
      const entry = { color: 'blue', '&': { color: 'red' } };
      sx({ a: entry });
      sx({ a: { ...entry } });
      expect(cssRules()).toHaveLength(2);
    });

    it('keeps a key that cleaning makes equal to an earlier key as its own rule', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({
        a: {
          '&:hover, & span': { margin: 0, color: 'red' },
          '&:hover': { marginTop: 4, width: 1, margin: 2 },
        },
      });
      const list = positions(a.base, ':hover').join(', ');
      expect(cssRules()).toEqual([
        `${list} { margin: 0; color: red; }`,
        `${list} { margin-top: 4px; width: 1px; margin: 2px; }`,
      ]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('keeps nested keys of two colliding blocks in their own rules', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({
        a: {
          '&:hover, & span': { '&::before': { content: '"a"' } },
          '&:hover': { '&::before': { width: 1 } },
        },
      });
      const list = positions(a.base, ':hover::before').join(', ');
      expect(cssRules()).toEqual([`${list} { content: "a"; }`, `${list} { width: 1px; }`]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('keeps an earlier !important when a later key collides after cleaning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const { a } = sx({
        a: {
          '&:hover': { color: 'red !important' },
          '&:hover, & span': { color: 'blue' },
          '&:hover, & b': { color: 'green' },
        },
      });
      const list = positions(a.base, ':hover').join(', ');
      expect(cssRules()).toEqual([
        `${list} { color: red !important; }`,
        `${list} { color: blue; }`,
        `${list} { color: green; }`,
      ]);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('re-registering an entry with colliding keys adds no rules', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { sx } = sxFor();
      const entry = { '&:hover': { color: 'red' }, '&:hover, & span': { color: 'blue' } };
      sx({ a: entry });
      sx({ a: { ...entry } });
      expect(cssRules()).toHaveLength(2);
    });
  });

  it('checks a nested key against every item of its parent list', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sx } = sxFor();
    const { a } = sx({ a: { '&, &::before': { '&:hover': { color: 'red' } } } });
    const hover = positions(a.base, ':hover');
    const before = positions(a.base, '::before:hover');
    const list = hover.flatMap((h, i) => [h, at(before, i)]);
    expect(cssRules()).toEqual([`${list.join(', ')} { color: red; }`]);
    expect(warn).not.toHaveBeenCalled();
  });
});
