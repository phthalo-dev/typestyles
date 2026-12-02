import { describe, it, expect, vi } from 'vite-plus/test';
import { toKebabCase, serializeStyle, resolveNestedSelector } from './serialize-style';

describe('toKebabCase', () => {
  it('leaves custom property names verbatim', () => {
    expect(toKebabCase('--var-ui-fontFamily-body')).toBe('--var-ui-fontFamily-body');
  });

  it('converts camelCase to kebab-case', () => {
    expect(toKebabCase('fontSize')).toBe('font-size');
    expect(toKebabCase('backgroundColor')).toBe('background-color');
    expect(toKebabCase('borderTopLeftRadius')).toBe('border-top-left-radius');
  });

  it('handles ms vendor prefix', () => {
    expect(toKebabCase('msTransform')).toBe('-ms-transform');
    expect(toKebabCase('msFlexAlign')).toBe('-ms-flex-align');
  });

  it('passes through already-kebab properties', () => {
    expect(toKebabCase('color')).toBe('color');
    expect(toKebabCase('display')).toBe('display');
  });
});

describe('serializeStyle', () => {
  it('serializes basic CSS properties', () => {
    const rules = serializeStyle('.button-base', {
      color: 'red',
      fontSize: '14px',
    });

    expect(rules).toHaveLength(1);
    expect(rules[0].css).toBe('.button-base { color: red; font-size: 14px; }');
  });

  it('converts numeric values to px', () => {
    const rules = serializeStyle('.box', {
      width: 100,
      height: 50,
      padding: 16,
    });

    expect(rules[0].css).toBe('.box { width: 100px; height: 50px; padding: 16px; }');
  });

  it('keeps unitless properties as numbers', () => {
    const rules = serializeStyle('.text', {
      fontWeight: 700,
      lineHeight: 1.5,
      opacity: 0.8,
      zIndex: 10,
    });

    expect(rules[0].css).toBe(
      '.text { font-weight: 700; line-height: 1.5; opacity: 0.8; z-index: 10; }',
    );
  });

  it('handles zero values without px', () => {
    const rules = serializeStyle('.box', { margin: 0, padding: 0 });
    expect(rules[0].css).toBe('.box { margin: 0; padding: 0; }');
  });

  it('keeps modern unitless properties as numbers', () => {
    const rules = serializeStyle('.media', {
      aspectRatio: 1.5,
      scale: 1.1,
      fontSizeAdjust: 0.5,
    });
    expect(rules[0].css).toBe('.media { aspect-ratio: 1.5; scale: 1.1; font-size-adjust: 0.5; }');
  });

  it('treats vendor-prefixed variants of unitless properties as unitless', () => {
    const rules = serializeStyle('.clamp', {
      WebkitLineClamp: 3,
      WebkitBoxFlex: 1,
    });
    expect(rules[0].css).toBe('.clamp { -webkit-line-clamp: 3; -webkit-box-flex: 1; }');
  });

  it('serializes nested selectors', () => {
    const rules = serializeStyle('.button', {
      color: 'blue',
      '&:hover': { color: 'red' },
      '&:disabled': { opacity: 0.5 },
    });

    expect(rules).toHaveLength(3);
    expect(rules[0].css).toBe('.button { color: blue; }');
    expect(rules[1].css).toBe('.button:hover { color: red; }');
    expect(rules[2].css).toBe('.button:disabled { opacity: 0.5; }');
  });

  it('serializes ancestor-prefixed selectors that end with &', () => {
    const rules = serializeStyle('.docs-prose-root', {
      fontSize: '14px',
      'html[data-mode="dark"] &': { lineHeight: 1.82 },
      '@media (prefers-color-scheme: dark)': {
        'html:not([data-mode="light"]) &': { lineHeight: 1.82 },
      },
    });

    expect(rules.map((r) => r.css)).toEqual([
      '.docs-prose-root { font-size: 14px; }',
      'html[data-mode="dark"] .docs-prose-root { line-height: 1.82; }',
      '@media (prefers-color-scheme: dark) { html:not([data-mode="light"]) .docs-prose-root { line-height: 1.82; } }',
    ]);
  });

  it('serializes descendant selectors', () => {
    const rules = serializeStyle('.nav', {
      '& a': { textDecoration: 'none' },
      '& > li': { listStyle: 'none' },
    });

    expect(rules[0].css).toBe('.nav a { text-decoration: none; }');
    expect(rules[1].css).toBe('.nav > li { list-style: none; }');
  });

  it('serializes media queries', () => {
    const rules = serializeStyle('.card', {
      display: 'flex',
      '@media (max-width: 768px)': {
        display: 'block',
      },
    });

    expect(rules).toHaveLength(2);
    expect(rules[0].css).toBe('.card { display: flex; }');
    expect(rules[1].css).toBe('@media (max-width: 768px) { .card { display: block; } }');
  });

  it('serializes container queries', () => {
    const rules = serializeStyle('.widget', {
      '@container (min-width: 400px)': {
        gridTemplateColumns: '1fr 1fr',
      },
    });

    expect(rules[0].css).toBe(
      '@container (min-width: 400px) { .widget { grid-template-columns: 1fr 1fr; } }',
    );
  });

  it('skips null/undefined values', () => {
    const rules = serializeStyle('.box', {
      color: 'red',
      background: undefined as unknown as string,
      border: null as unknown as string,
    });

    expect(rules[0].css).toBe('.box { color: red; }');
  });

  it('returns empty array for all-null properties', () => {
    const rules = serializeStyle('.empty', {});
    expect(rules).toHaveLength(0);
  });

  it('serializes attribute selectors', () => {
    const rules = serializeStyle('.button', {
      color: 'blue',
      '[data-variant="primary"]': { backgroundColor: 'blue' },
      '[disabled]': { opacity: 0.5 },
      '[data-size]': { padding: '8px' },
    });

    expect(rules).toHaveLength(4);
    expect(rules[0].css).toBe('.button { color: blue; }');
    expect(rules[1].css).toBe('.button[data-variant="primary"] { background-color: blue; }');
    expect(rules[2].css).toBe('.button[disabled] { opacity: 0.5; }');
    expect(rules[3].css).toBe('.button[data-size] { padding: 8px; }');
  });

  it('serializes attribute selector operators and aria/data selectors', () => {
    const rules = serializeStyle('.trigger', {
      '&[data-state="open"]': { opacity: 1 },
      '&[data-side^="top"]': { marginTop: '4px' },
      '&[data-value$="-lg"]': { padding: '12px' },
      '&[data-name*="admin"]': { fontWeight: 700 },
      '&[data-flags~="selected"]': { borderStyle: 'solid' },
      '&[lang|="en"]': { fontFamily: 'system-ui' },
      '&[aria-expanded="true"]': { backgroundColor: 'blue' },
      '&[aria-selected="true"]': { color: 'white' },
      '&[data-theme="dark" i]': { color: 'white' },
    });

    expect(rules.map((r) => r.css)).toEqual([
      '.trigger[data-state="open"] { opacity: 1; }',
      '.trigger[data-side^="top"] { margin-top: 4px; }',
      '.trigger[data-value$="-lg"] { padding: 12px; }',
      '.trigger[data-name*="admin"] { font-weight: 700; }',
      '.trigger[data-flags~="selected"] { border-style: solid; }',
      '.trigger[lang|="en"] { font-family: system-ui; }',
      '.trigger[aria-expanded="true"] { background-color: blue; }',
      '.trigger[aria-selected="true"] { color: white; }',
      '.trigger[data-theme="dark" i] { color: white; }',
    ]);
  });

  it('prefixes comma-separated attribute selector lists with the parent selector', () => {
    const rules = serializeStyle('.item', {
      '[data-state="open"], [aria-expanded="true"]': { opacity: 1 },
    });

    expect(rules).toHaveLength(1);
    expect(rules[0].css).toBe(
      '.item[data-state="open"], .item[aria-expanded="true"] { opacity: 1; }',
    );
  });
});

describe('nested & under a selector-list parent', () => {
  it('substitutes & into every parent item', () => {
    const rules = serializeStyle('.x', {
      '[data-color-mode="dark"] &, &[data-color-mode="dark"]': {
        '& [data-codeblock] .hljs-emphasis': { fontStyle: 'italic' },
      },
    } as never);
    const css = rules.map((r) => r.css).join('\n');
    expect(css).toContain(
      '[data-color-mode="dark"] .x [data-codeblock] .hljs-emphasis, .x[data-color-mode="dark"] [data-codeblock] .hljs-emphasis {',
    );
  });

  it('takes the cross product when the nested key is itself a list', () => {
    expect(resolveNestedSelector('.a, .b', '&:hover, & .c')).toBe(
      '.a:hover, .a .c, .b:hover, .b .c',
    );
  });

  it('leaves single-selector parents unchanged', () => {
    expect(resolveNestedSelector('.a:is(.b, .c)', '& > p')).toBe('.a:is(.b, .c) > p');
  });
});

describe('nested selector lists are relative selectors (CSS Nesting)', () => {
  const css = (props: Record<string, unknown>) =>
    serializeStyle('.x', props as never)
      .map((r) => r.css)
      .join('\n');

  it('gives items without & an implied descendant prefix', () => {
    expect(css({ '& .a, .b': { color: 'blue' } })).toBe('.x .a, .x .b { color: blue; }');
    expect(css({ '.a, .b': { color: 'blue' } })).toBe('.x .a, .x .b { color: blue; }');
  });

  it('treats a key without & that starts with a selector character as a nested selector', () => {
    expect(css({ '.c': { color: 'green' } })).toBe('.x .c { color: green; }');
    expect(css({ '#id': { color: 'green' } })).toBe('.x #id { color: green; }');
    expect(css({ '*': { margin: 0 } })).toBe('.x * { margin: 0; }');
  });

  it('puts & before a leading combinator', () => {
    expect(css({ '> li': { color: 'red' } })).toBe('.x > li { color: red; }');
    expect(css({ '+ .b': { color: 'red' } })).toBe('.x + .b { color: red; }');
    expect(css({ '~ .b, > .c': { color: 'red' } })).toBe('.x ~ .b, .x > .c { color: red; }');
  });

  it('does not split commas inside :is() / attribute values', () => {
    expect(css({ '.a:is(.b, .c), [data-x="1,2"]': { color: 'red' } })).toBe(
      '.x .a:is(.b, .c), .x[data-x="1,2"] { color: red; }',
    );
  });

  it('keeps & and [ keys emitting what they did before', () => {
    expect(css({ '&:hover': { color: 'red' } })).toBe('.x:hover { color: red; }');
    expect(css({ '.wrap &': { color: 'red' } })).toBe('.wrap .x { color: red; }');
    expect(css({ '[a], [b]': { color: 'red' } })).toBe('.x[a], .x[b] { color: red; }');
  });

  it('takes the cross product with a list parent', () => {
    expect(resolveNestedSelector('.p .x, .x.q', '.a, .b')).toBe(
      '.p .x .a, .p .x .b, .x.q .a, .x.q .b',
    );
  });

  it('does not treat properties or custom properties as selectors', () => {
    expect(css({ color: 'red', '--foo': 'bar', '-webkit-x': 'y' })).toContain('--foo: bar');
    expect(resolveNestedSelector('.x', 'color')).toBeNull();
    expect(resolveNestedSelector('.x', '--foo')).toBeNull();
  });

  it('attaches bare pseudo-classes and pseudo-elements to the parent itself', () => {
    expect(css({ ':hover': { color: 'red' } })).toBe('.x:hover { color: red; }');
    expect(css({ '::before': { content: '""' } })).toBe('.x::before { content: ""; }');
    expect(css({ ':hover, :focus-visible': { color: 'red' } })).toBe(
      '.x:hover, .x:focus-visible { color: red; }',
    );
    expect(css({ ':not(.a) .b': { color: 'red' } })).toBe('.x:not(.a) .b { color: red; }');
  });

  it('treats :root and :host as ancestors, so a bare key is a descendant', () => {
    expect(css({ ':root .a': { color: 'red' } })).toBe('.x :root .a { color: red; }');
    expect(css({ ':host(.dark) .a': { color: 'red' } })).toBe('.x :host(.dark) .a { color: red; }');
  });

  it('does not substitute & inside quoted attribute values', () => {
    expect(css({ '&[data-x="a&b"]': { color: 'red' } })).toBe('.x[data-x="a&b"] { color: red; }');
  });

  it('warns and skips a selector key whose value is not an object', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(css({ '.a': 'red' })).toBe('');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('".a"'));
    } finally {
      warn.mockRestore();
    }
  });

  it('suggests & when an element selector is mistaken for a property', () => {
    expect(() =>
      serializeStyle('.x', { li: { color: 'red' } } as never, {
        breakpoints: { sm: '(min-width: 640px)' },
      }),
    ).toThrow(/"& li"/);
  });

  it('uses & with a space for a descendant pseudo', () => {
    expect(css({ '& :hover': { color: 'red' } })).toBe('.x :hover { color: red; }');
  });
});

describe('custom property declarations', () => {
  const css = (props: Record<string, unknown>) =>
    serializeStyle('.x', props as never)
      .map((r) => r.css)
      .join('\n');

  it('keeps --* names and unitless numbers verbatim', () => {
    const out = css({
      '--var-ui-fontFamily-body': 'Allo, sans-serif',
      '--opacity': 0.5,
      '--n': 2,
      '--zero': 0,
    });
    expect(out).toContain('--var-ui-fontFamily-body: Allo, sans-serif');
    expect(out).toContain('--opacity: 0.5');
    expect(out).toContain('--n: 2');
    expect(out).toContain('--zero: 0');
    expect(out).not.toContain('px');
  });

  it('keeps --* names inside nested selectors and at-rules', () => {
    const out = css({
      '&:hover': { '--minWidth': '0px' },
      '@media (min-width: 1px)': { '--maxWidth': '1px' },
    });
    expect(out).toContain('--minWidth: 0px');
    expect(out).toContain('--maxWidth: 1px');
  });
});

describe('nested selectors with breakpoints registered', () => {
  it('does not report an unknown breakpoint for a bare nested selector', () => {
    const rules = serializeStyle(
      '.x',
      { '.c': { color: 'green' }, '> li, .d': { color: 'red' } } as never,
      { breakpoints: { sm: '(min-width: 640px)' } },
    );
    expect(rules.map((r) => r.css)).toEqual([
      '.x .c { color: green; }',
      '.x > li, .x .d { color: red; }',
    ]);
  });
});
