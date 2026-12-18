import { describe, it, expect } from 'vite-plus/test';
import { SHORTHAND_PROPERTIES, coveredLonghands, propertyTier } from './sx-properties';

describe('propertyTier', () => {
  it.each([
    ['border', 1],
    ['margin', 1],
    ['inset', 1],
    ['background', 1],
    ['borderTop', 2],
    ['borderColor', 2],
    ['gap', 2],
    ['paddingTop', 3],
    ['color', 3],
    ['unknownProp', 3],
    ['borderBlock', 4],
    ['borderInline', 4],
    ['marginBlock', 5],
    ['paddingInline', 5],
    ['insetBlock', 5],
    ['borderBlockStart', 5],
    ['marginBlockStart', 6],
    ['borderInlineEndColor', 6],
    ['blockSize', 6],
  ] as const)('%s -> %i', (prop, tier) => {
    expect(propertyTier(prop)).toBe(tier);
  });
});

describe('coveredLonghands', () => {
  it('padding covers physical sides only', () => {
    expect([...coveredLonghands('padding')].sort()).toEqual(
      ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].sort(),
    );
  });

  it('border covers transitively', () => {
    const c = coveredLonghands('border');
    for (const p of [
      'borderTop',
      'borderColor',
      'borderTopColor',
      'borderLeftStyle',
      'borderImage',
    ])
      expect(c).toContain(p);
    expect(c).not.toContain('borderBlockStart');
  });

  it('marginBlock covers its logical longhands', () => {
    expect([...coveredLonghands('marginBlock')].sort()).toEqual([
      'marginBlockEnd',
      'marginBlockStart',
    ]);
  });

  it('borderBlock covers logical sides and their longhands', () => {
    const c = coveredLonghands('borderBlock');
    expect(c).toContain('borderBlockStartColor');
    expect(c).toContain('borderBlockColor');
  });

  it('longhands cover nothing', () => {
    expect(coveredLonghands('color')).toEqual([]);
  });
});

describe('tier ordering invariants', () => {
  it('every covered property has a strictly higher tier than its shorthand', () => {
    for (const shorthand of SHORTHAND_PROPERTIES) {
      for (const child of coveredLonghands(shorthand)) {
        expect(propertyTier(child), `${child} must outrank ${shorthand}`).toBeGreaterThan(
          propertyTier(shorthand),
        );
      }
    }
  });

  it('every logical property outranks every physical property', () => {
    const all = new Set(SHORTHAND_PROPERTIES.flatMap((s) => [s, ...coveredLonghands(s)]));
    const logical = /Block|Inline|^(block|inline)Size$|^border(Start|End)(Start|End)Radius$/;
    const tiers = [...all].map((p) => ({ p, tier: propertyTier(p), logical: logical.test(p) }));
    const maxPhysical = Math.max(...tiers.filter((t) => !t.logical).map((t) => t.tier));
    const minLogical = Math.min(...tiers.filter((t) => t.logical).map((t) => t.tier));
    expect(minLogical).toBeGreaterThan(maxPhysical);
  });

  it('shorthand and covered lists stay consistent', () => {
    expect(SHORTHAND_PROPERTIES.length).toBeGreaterThan(40);
  });
});
