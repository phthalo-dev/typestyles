import { designTokens as t } from '@var-ui/core';
import { recipe } from './typestyles';

/**
 * The typestyles wordmark: "type" in the display serif (the TypeScript half), "styles" set in
 * mono on an accent block with a hard ink offset (the CSS half), echoing the homepage hero's
 * "real CSS" box. Colors are explicit so the header link's own color never leaks in.
 */
export const wordmark = recipe({
  name: 'wordmark',
  slots: ['root', 'type', 'styles'],
  styles: {
    base: {
      root: {
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: '0.08em',
        fontSize: '1.375rem',
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: t.color.text.primary,
        textDecoration: 'none',
        userSelect: 'none',
      },
      type: {
        fontFamily: t.fontFamily.display,
        fontStyle: 'italic',
        fontWeight: 800,
        letterSpacing: '-0.035em',
        /* Fraunces' italic overhangs its box; keep the "e" clear of the block. */
        paddingInlineEnd: '0.06em',
      },
      styles: {
        fontFamily: t.fontFamily.mono,
        fontSize: '0.72em',
        fontWeight: t.fontWeight.bold,
        letterSpacing: '-0.02em',
        paddingBlock: '0.16em 0.2em',
        paddingInline: '0.28em',
        color: t.color.tone.accent.foregroundOnBackground,
        backgroundColor: t.color.tone.accent.background,
        boxShadow: `0.12em 0.12em 0 0 ${t.color.text.primary}`,
      },
    },
  },
});
