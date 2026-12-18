import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vite-plus/test';
import { reset } from 'typestyles';
import { runTypestylesBuild } from './index';

describe('runTypestylesBuild (sx() extraction)', () => {
  it('keeps the position selector list and at-rule wrapping', async () => {
    const projectRoot = process.cwd();
    const tempDir = await mkdtemp(join(tmpdir(), 'typestyles-sx-extract-'));
    const libFile = join(tempDir, 'sx-fixture.ts');
    const entryFile = join(tempDir, 'entry.ts');

    await writeFile(
      libFile,
      `
import { createTypeStyles } from 'typestyles';

const { sx } = createTypeStyles({ scopeId: 'fx' });

export const flush = sx({
  flush: {
    marginBlock: 0,
    '@media (min-width: 1px)': { color: 'red' },
  },
});
`,
      'utf8',
    );

    await writeFile(
      entryFile,
      `
import './sx-fixture';
globalThis.__typestylesSxExtractMarker = true;
`,
      'utf8',
    );

    try {
      reset();
      const css = await runTypestylesBuild({
        root: projectRoot,
        modules: [relative(projectRoot, entryFile)],
      });

      expect(css).toContain('-sx-flush-');
      expect(css).toContain('-4:not(#\\#):not(#\\#):not(#\\#):not(#\\#)');

      const mediaStart = css.indexOf('@media (min-width: 1px)');
      expect(mediaStart).toBeGreaterThanOrEqual(0);
      expect(css.slice(mediaStart)).toContain('-1:not(#\\#)');
    } finally {
      reset();
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});
