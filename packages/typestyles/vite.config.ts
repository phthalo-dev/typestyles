import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';

// Browser tests (`*.browser.test.ts`) run in headless Chromium via Playwright. Fail early with an
// actionable message instead of Playwright's launch error when the browser is not installed.
// Only checked for test runs, so `vp pack` (build, benchmark and release jobs) needs no browser.
const chromiumPath = chromium.executablePath();
if (process.argv.some((arg) => /[\\/]vitest\.mjs$/.test(arg)) && !existsSync(chromiumPath)) {
  throw new Error(
    `Playwright Chromium is not installed (expected ${chromiumPath}).\n` +
      'Run `pnpm --filter typestyles exec playwright install chromium` once, then retry.',
  );
}

export default defineConfig({
  test: {
    // Vitest v4 compatibility: preserve mock call history.
    // Remove after tests no longer rely on calls from setup or earlier tests.
    // https://viteplus.dev/guide/vitest-v5#remove-unneeded-compatibility-settings
    // https://vitest.dev/guide/migration/#clearmocks-is-enabled-by-default
    clearMocks: false,
    alias: { '#sheet': new URL('./src/sheet.ts', import.meta.url).pathname },
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: ['src/**/*.test.ts'],
          exclude: ['**/node_modules/**', 'src/**/*.browser.test.ts'],
        },
      },
      {
        // Live-CSSOM behaviour jsdom does not model (CSS Nesting gives every
        // CSSStyleRule a `cssRules` list), in headless Chromium.
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.browser.test.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
  pack: [
    {
      fixedExtension: false,
      outputOptions: (options, format) => ({
        ...options,
        comments: false,
        // Readable, collision-free chunk names (tsdown hashes non-entry chunks by default).
        // The d.ts plugin derives .d.ts / .d.cts from the JS extension it is given.
        chunkFileNames: `chunks/[name]${format === 'cjs' ? '.cjs' : '.js'}`,
      }),
      entry: {
        index: 'src/index.ts',
        color: 'src/color-entry.ts',
        'color-scale': 'src/color-scale-entry.ts',
        'token-scale': 'src/token-scale-entry.ts',
        dtcg: 'src/dtcg-entry.ts',
        globals: 'src/globals.ts',
        css: 'src/css-entry.ts',
        server: 'src/server.ts',
        hmr: 'src/hmr.ts',
        build: 'src/build.ts',
        testing: 'src/testing.ts',
        inspect: 'src/inspect.ts',
        lite: 'src/lite.ts',
        // The sheet is the only module that differs between the full runtime and
        // zero-runtime builds. Both ship as standalone files. Source modules
        // import `#sheet` (kept external here); scripts/rewrite-sheet-imports.mjs
        // then turns that into a relative `./sheet.js` so every bundler resolves
        // it with no `imports`-field support, and the bundler integrations
        // redirect that one file to `sheet-noop.js` in zero-runtime builds.
        sheet: 'src/sheet.ts',
        'sheet-noop': 'src/sheet-noop.ts',
      },
      format: ['esm', 'cjs'],
      dts: true,
      sourcemap: true,
      clean: true,
      treeshake: true,
      deps: {
        // tsdown <0.23 compatibility: resolve external dependency subpaths.
        // Remove to preserve subpath imports as written (the new default).
        // https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
        resolveDepSubpath: true,
        neverBundle: ['node:async_hooks', '#sheet'],
      },
      target: false,
    },
  ],
});
