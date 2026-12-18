import { colorModes, createTypeStyles, variant } from 'typestyles';

export const { recipe, tokens } = createTypeStyles({
  scopeId: 'app',
  colorModes,
});

export const color = tokens.create('color', {
  accent: { light: '#c2410c', dark: '#fb923c' },
  onAccent: { light: '#fffaf5', dark: '#1c0d04' },
});

export const button = recipe({
  name: 'button',
  variants: {
    intent: variant.enum(['solid', 'outline', 'ghost'], {
      default: 'solid',
    }),
    size: variant.enum(['sm', 'lg'], { default: 'sm' }),
  },
  styles: {
    base: {
      fontFamily: 'inherit',
      fontWeight: 600,
      color: color.accent,
      backgroundColor: 'transparent',
      border: `2px solid ${color.accent}`,
      cursor: 'pointer',
    },
    variants: {
      intent: {
        solid: {
          backgroundColor: color.accent,
          color: color.onAccent,
        },
        outline: { boxShadow: `4px 4px 0 ${color.accent}` },
        ghost: { borderColor: 'transparent' },
      },
      size: {
        sm: { padding: '6px 14px', fontSize: '14px' },
        lg: { padding: '12px 22px', fontSize: '18px' },
      },
    },
  },
});
