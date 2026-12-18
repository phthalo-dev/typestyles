import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import { docsThemeClassName } from './theme';

describe('docs theme', () => {
  it('astro.config.mjs names the same theme class the pages apply', () => {
    const config = readFileSync(
      fileURLToPath(new URL('../astro.config.mjs', import.meta.url)),
      'utf8',
    );
    expect(config).toContain(`'${docsThemeClassName}'`);
  });
});
