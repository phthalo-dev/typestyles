import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { createTypeStyles } from './create-type-styles';
import { createOverrideHmrSlot, invalidateKeys, invalidatePrefix } from './hmr';
import { createKeyframes } from './keyframes';
import { flushSync, insertRule, reset, TYPESTYLES_STYLE_ID } from './sheet';

const RED = 'rgb(255, 0, 0)';
const GREEN = 'rgb(0, 128, 0)';
const BLUE = 'rgb(0, 0, 255)';
const BLACK = 'rgb(0, 0, 0)';

function mount(className: string, parent: HTMLElement = document.body): HTMLElement {
  const el = document.createElement('div');
  el.className = className;
  parent.append(el);
  return el;
}

const color = (el: Element) => getComputedStyle(el).color;
const spaceMd = (el: Element) => getComputedStyle(el).getPropertyValue('--live-space-md');

function animate(name: string): HTMLElement {
  const el = mount('');
  el.style.animation = `${name} 1s paused`;
  return el;
}

/**
 * An empty `@layer gone {}` declared first puts layer `gone` before `kept`, so `kept` wins
 * and `.layer-order` is red. Without that empty block `kept` comes first and it turns blue.
 */
function registerEmptyLayerThatSetsOrder(): HTMLElement {
  insertRule('user:layer-order', '@layer gone {}');
  insertRule('user:kept', `@layer kept { .layer-order { color: ${RED}; } }`);
  insertRule('user:gone', `@layer gone { .layer-order { color: ${BLUE}; } }`);
  flushSync();
  const el = mount('layer-order');
  expect(color(el)).toBe(RED);
  return el;
}

// reset() removes the live `#typestyles` <style> and the fallback <style>, CSSOM included.
beforeEach(() => reset());
afterEach(() => {
  reset();
  document.body.replaceChildren();
});

describe('runtime theme lifecycle keeps unrelated live CSS', () => {
  it('createTheme with replace keeps other themes and styles applied (#395)', () => {
    const { tokens, style } = createTypeStyles({ scopeId: 'live' });
    const base = tokens.createTheme({ name: 'base', tokens: { space: { md: '16px' } } });
    const box = style('box', { paddingTop: '7px' });
    const el = mount(`${base.className} ${box}`);
    flushSync();
    expect(spaceMd(el)).toBe('16px');
    expect(getComputedStyle(el).paddingTop).toBe('7px');

    const probe = tokens.createTheme({ name: 'probe', tokens: { space: { md: '4px' } } });
    flushSync();

    expect(spaceMd(el)).toBe('16px');
    expect(getComputedStyle(el).paddingTop).toBe('7px');
    expect(spaceMd(mount(probe.className))).toBe('4px');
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

    expect(spaceMd(appEl)).toBe('16px');
    expect(spaceMd(docEl)).toBe('');
  });

  it('disposeTheme removes the theme rule from a shared @media block and keeps its sibling', () => {
    const { tokens } = createTypeStyles({ scopeId: 'live' });
    const doc = tokens.createTheme({ name: 'doc', tokens: { space: { md: '4px' } } });
    insertRule(
      'user:shared-media',
      `@media (min-width: 1px) { .${doc.className} { color: ${BLUE}; } .media-sibling { color: ${GREEN}; } }`,
    );
    flushSync();
    const docEl = mount(doc.className);
    const sibling = mount('media-sibling');
    expect(color(docEl)).toBe(BLUE);

    tokens.disposeTheme('doc');
    flushSync();

    expect(color(docEl)).toBe(BLACK);
    expect(color(sibling)).toBe(GREEN);
  });

  it('keeps @keyframes, empty ones included, when a theme is replaced or disposed', () => {
    const { tokens } = createTypeStyles({ scopeId: 'live' });
    const fade = createKeyframes('live-fade', { from: { opacity: 0.25 }, to: { opacity: 1 } });
    // An empty @keyframes still runs an animation (and fires its events).
    const placeholder = createKeyframes('live-placeholder', {});
    tokens.createTheme({ name: 'doc', tokens: { space: { md: '4px' } } });
    flushSync();
    const faded = animate(fade);
    const placeheld = animate(placeholder);
    expect(faded.getAnimations()).toHaveLength(1);
    expect(placeheld.getAnimations()).toHaveLength(1);

    tokens.createTheme({ name: 'doc', tokens: { space: { md: '8px' } } });
    tokens.disposeTheme('doc');
    flushSync();

    expect(getComputedStyle(faded).opacity).toBe('0.25');
    expect(placeheld.getAnimations()).toHaveLength(1);
  });

  it('createTheme and disposeTheme keep an intentionally empty @layer block', () => {
    const el = registerEmptyLayerThatSetsOrder();
    const { tokens } = createTypeStyles({ scopeId: 'live' });
    tokens.createTheme({ name: 'doc', tokens: { space: { md: '4px' } } });
    flushSync();

    tokens.createTheme({ name: 'doc', tokens: { space: { md: '8px' } } });
    flushSync();
    expect(color(el)).toBe(RED);

    tokens.disposeTheme('doc');
    flushSync();
    expect(color(el)).toBe(RED);
  });
});

describe('HMR invalidation keeps unrelated live CSS', () => {
  it.each([
    '@media (min-width: 1px)',
    '@supports (display: grid)',
    '@layer hmr',
    '@container (min-width: 1px)',
    '@scope (.scope-root)',
  ])('invalidatePrefix removes one rule inside %s and keeps its sibling', (atRule) => {
    insertRule(
      'user:group',
      `${atRule} { .gone-a { color: ${BLUE}; } .kept-a { color: ${GREEN}; } }`,
    );
    flushSync();
    const root = mount('scope-root');
    root.style.containerType = 'inline-size';
    const gone = mount('gone-a', root);
    const kept = mount('kept-a', root);
    expect(color(gone)).toBe(BLUE);
    expect(color(kept)).toBe(GREEN);

    invalidatePrefix('.gone-');

    expect(color(gone)).toBe(BLACK);
    expect(color(kept)).toBe(GREEN);
  });

  it('invalidatePrefix removes one rule inside @starting-style and keeps its sibling', () => {
    insertRule('user:group', `@starting-style { .gone-a { opacity: 0; } .kept-a { opacity: 0; } }`);
    flushSync();

    invalidatePrefix('.gone-');

    // Headless Chromium runs no transition here, so read the live sheet instead of a color.
    const style = document.getElementById(TYPESTYLES_STYLE_ID) as HTMLStyleElement;
    const text = Array.from(style.sheet?.cssRules ?? [], (rule) => rule.cssText).join('\n');
    expect(text).toContain('.kept-a');
    expect(text).not.toContain('.gone-a');
  });

  it('invalidatePrefix deletes a @layer block it emptied', () => {
    // `#008000` reads back from the CSSOM as `rgb(0, 128, 0)`, so this block does not match its
    // registered text and is only reached by descending into it.
    insertRule('.gone-first', '@layer gone { .gone-first { color: #008000; } }');
    insertRule('user:kept', `@layer kept { .layer-order { color: ${RED}; } }`);
    insertRule('user:gone', `@layer gone { .layer-order { color: ${BLUE}; } }`);
    flushSync();
    const el = mount('layer-order');
    expect(color(el)).toBe(RED);

    invalidatePrefix('.gone-');

    // The emptied block no longer declares `gone` first, so the later `gone` layer wins.
    expect(color(el)).toBe(BLUE);
  });

  it('invalidatePrefix keeps an intentionally empty @layer block', () => {
    const el = registerEmptyLayerThatSetsOrder();
    insertRule('.gone-b', `@media (min-width: 1px) { .gone-b { color: ${BLUE}; } }`);
    flushSync();

    invalidatePrefix('.gone-');

    expect(color(el)).toBe(RED);
  });

  it('invalidatePrefix removes a style rule with nested children and keeps another', () => {
    // `#008000` reads back as `rgb(0, 128, 0)`, so the rule is matched by selector, not by text.
    insertRule('.card', `.card { color: #008000; & .title { color: ${BLUE}; } }`);
    insertRule('.panel', `.panel { color: ${GREEN}; & .title { color: ${RED}; } }`);
    flushSync();
    const cardTitle = mount('title', mount('card'));
    const panelTitle = mount('title', mount('panel'));
    expect(color(cardTitle)).toBe(BLUE);

    invalidatePrefix('.card');

    expect(color(cardTitle)).toBe(BLACK);
    expect(color(panelTitle)).toBe(RED);
  });

  it('invalidateKeys removes a @keyframes rule by key', () => {
    const fade = createKeyframes('hmr-fade', { from: { opacity: 0.25 }, to: { opacity: 1 } });
    flushSync();
    const el = animate(fade);
    expect(el.getAnimations()).toHaveLength(1);

    invalidateKeys([`keyframes:${fade}`], []);

    expect(el.getAnimations()).toHaveLength(0);
  });

  it('disposing an override HMR slot removes only its overrides', () => {
    const { tokens, recipe, override } = createTypeStyles({ scopeId: 'live' });
    const app = tokens.createTheme({ name: 'app', tokens: { space: { md: '16px' } } });
    const button = recipe({ name: 'live-btn', styles: { base: { color: GREEN } } });
    const slot = createOverrideHmrSlot();
    slot.activate();
    override({
      recipe: button,
      selectorPrefix: `.${app.className}`,
      styles: { base: { color: BLUE } },
    });
    slot.deactivate();
    flushSync();
    const themed = mount(button().className, mount(app.className));
    expect(color(themed)).toBe(BLUE);

    slot.dispose();
    flushSync();

    expect(color(themed)).toBe(GREEN);
    expect(spaceMd(themed)).toBe('16px');
  });
});
