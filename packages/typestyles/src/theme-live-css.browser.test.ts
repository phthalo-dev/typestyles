import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { createTypeStyles } from './create-type-styles';
import { flushSync, reset } from './sheet';

function mount(className: string): HTMLElement {
  const el = document.createElement('div');
  el.className = className;
  document.body.append(el);
  return el;
}

describe('runtime theme lifecycle keeps unrelated live CSS', () => {
  beforeEach(() => reset());
  afterEach(() => document.body.replaceChildren());

  it('createTheme with replace keeps other themes and styles applied (#395)', () => {
    const { tokens, style } = createTypeStyles({ scopeId: 'live' });
    const base = tokens.createTheme({ name: 'base', tokens: { space: { md: '16px' } } });
    const box = style('box', { paddingTop: '7px' });
    const el = mount(`${base.className} ${box}`);
    flushSync();
    expect(getComputedStyle(el).getPropertyValue('--live-space-md')).toBe('16px');
    expect(getComputedStyle(el).paddingTop).toBe('7px');

    tokens.createTheme({ name: 'probe', tokens: { space: { md: '4px' } } });
    flushSync();

    expect(getComputedStyle(el).getPropertyValue('--live-space-md')).toBe('16px');
    expect(getComputedStyle(el).paddingTop).toBe('7px');
    expect(getComputedStyle(mount(`theme-live-probe`)).getPropertyValue('--live-space-md')).toBe(
      '4px',
    );
  });

  it('disposeTheme removes only the disposed theme (#379)', () => {
    const { tokens } = createTypeStyles({ scopeId: 'live' });
    const app = tokens.createTheme({ name: 'app', tokens: { space: { md: '16px' } } });
    const doc = tokens.createTheme({ name: 'doc', tokens: { space: { md: '4px' } } });
    const appEl = mount(app.className);
    const docEl = mount(doc.className);
    flushSync();

    tokens.disposeTheme('doc');
    flushSync();

    expect(getComputedStyle(appEl).getPropertyValue('--live-space-md')).toBe('16px');
    expect(getComputedStyle(docEl).getPropertyValue('--live-space-md')).toBe('');
  });
});
