import {
  createDesignTheme,
  designTokens as t,
  mergeThemeOverrides,
  tokenValues,
} from '@var-ui/core';

/**
 * typestyles.dev on VarUI: the homepage's print look applied to the whole kit. Warm paper and
 * ink, black hairlines, square corners, hard offset shadows, an orange accent (the same values as
 * the homepage demo's `--app-color-accent`), Fraunces for reading and headings, mono for code.
 *
 * `patch` is deep-merged onto VarUI's default tokens; anything not set here keeps the kit value.
 * The merge happens here because @var-ui/core 0.14.0 emits only the patched variables on a custom
 * theme's class, so replacing the default class would drop the rest. TODO: drop the explicit merge
 * when the pin moves past var-ui#361, where `createDesignTheme` merges onto the defaults itself.
 * The class name (`theme-var-ui-typestyles`) is repeated in `astro.config.mjs`, which can't import
 * this module; `theme.test.ts` keeps the two in step.
 */

const ink = '#14110D';
const paper = '#F5F1E9';

/** Dark field: soft and warm, not ink-black, so it pairs with the cream light mode. */
const hue = 88;
const dark = (l: string, c: number) => `oklch(${l} ${c} ${hue})`;

const accent = { light: '#C2410C', dark: '#FB923C' };
const accentStrong = { light: '#9A3412', dark: '#FDBA74' };

/** Hard offset in ink (light) or a deep hue-matched block (dark). */
const offset = { light: ink, dark: dark('6.5%', 0.035) };
const hardShadow = (px: number) => ({
  light: `${px}px ${px}px 0 0 ${offset.light}`,
  dark: `${px}px ${px}px 0 0 ${offset.dark}`,
});

const serif =
  '"Fraunces", "Iowan Old Style", "Apple Garamond", Baskerville, "Palatino Linotype", Palatino, Georgia, serif';

const patch = {
  color: {
    background: {
      app: { light: paper, dark: dark('23%', 0.012) },
      surface: { light: '#FAF8F2', dark: dark('27%', 0.011) },
      subtle: { light: 'var(--var-ui-color-palette-sand-2)', dark: dark('31%', 0.01) },
      elevated: { light: '#FFFCF6', dark: dark('27%', 0.011) },
      secondary: { light: 'var(--var-ui-color-palette-sand-3)', dark: dark('33%', 0.01) },
      tertiary: { light: 'var(--var-ui-color-palette-sand-4)', dark: dark('38%', 0.011) },
      code: { light: '#FAF8F2', dark: dark('27%', 0.011) },
      codeHeader: { light: 'var(--var-ui-color-palette-sand-2)', dark: dark('31%', 0.01) },
    },
    text: {
      primary: { light: ink, dark: dark('95.5%', 0.006) },
      secondary: { light: 'var(--var-ui-color-palette-stone-8)', dark: dark('78%', 0.012) },
    },
    border: {
      default: { light: ink, dark: dark('40%', 0.02) },
      strong: { light: ink, dark: dark('54%', 0.026) },
      subtle: { light: 'var(--var-ui-color-palette-sand-4)', dark: dark('36%', 0.02) },
    },
    tone: {
      accent: {
        background: accent,
        foreground: accent,
        subtleBackground: {
          light: `color-mix(in oklch, ${accent.light} 12%, transparent)`,
          dark: `color-mix(in oklch, ${accent.dark} 14%, transparent)`,
        },
        border: {
          light: `color-mix(in oklch, ${accent.light} 40%, transparent)`,
          dark: `color-mix(in oklch, ${accent.dark} 40%, transparent)`,
        },
        foregroundOnBackground: { light: '#FFFCF6', dark: ink },
      },
    },
    link: { hover: accentStrong },
    overlay: { shadow: offset },
  },
  radius: { none: '0', sm: '0', md: '0', lg: '0', xl: '0', navItem: '0' },
  shadow: {
    xs: hardShadow(1),
    sm: hardShadow(2),
    md: hardShadow(3),
    lg: hardShadow(4),
    xl: hardShadow(5),
  },
  fontFamily: { body: serif, display: serif },
};

/** Ink-tinted fill shared with the homepage's inline code: visible on paper and the dark field. */
const inkTint = (pct: number) =>
  `color-mix(in oklch, ${t.color.text.primary} ${pct}%, transparent)`;

export const docsTheme = createDesignTheme({
  name: 'typestyles',
  tokens: mergeThemeOverrides(tokenValues, patch),
  components: {
    /**
     * Header search trigger: the kit's `command` look is a sand field with a pale border around a
     * black-bordered key cap. Here it is a surface field on the same ink hairline as the rest of the
     * bar, a mono prompt like the homepage's labels, and a quiet tinted `⌘K` chip.
     */
    'search-input': {
      styles: {
        variants: {
          variant: {
            command: {
              root: {
                backgroundColor: t.color.background.surface,
                borderColor: t.color.border.default,
                transition: 'box-shadow 120ms ease, background-color 120ms ease',
                '&:hover': {
                  borderColor: t.color.border.default,
                  boxShadow: t.shadow.sm,
                },
              },
              triggerLabel: {
                fontFamily: t.fontFamily.mono,
                fontSize: '0.8125rem',
                letterSpacing: '0.01em',
              },
              shortcut: {
                '& kbd': {
                  borderColor: 'transparent',
                  backgroundColor: inkTint(8),
                  color: t.color.text.secondary,
                },
              },
            },
          },
        },
      },
    },
  },
});

export const docsThemeClassName = docsTheme.className;
