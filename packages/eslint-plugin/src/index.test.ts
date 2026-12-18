import { describe, expect, it } from 'vite-plus/test';
import plugin, { configs, rules } from './index';

describe('configs', () => {
  it('app extends recommended with no-reach-in-selectors', () => {
    expect(configs.app.rules).toEqual({
      ...configs.recommended.rules,
      '@typestyles/no-reach-in-selectors': 'error',
    });
  });

  it('every configured rule exists on the plugin', () => {
    for (const config of Object.values(configs)) {
      for (const name of Object.keys(config.rules)) {
        expect(rules).toHaveProperty(name.replace('@typestyles/', ''));
      }
      expect(config.plugins['@typestyles']).toBe(plugin);
    }
  });
});
