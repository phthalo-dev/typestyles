/**
 * Shorthand/longhand knowledge for `sx()` overrides.
 *
 * - `propertyTier` orders override rules so a longhand beats a shorthand and a
 *   logical property beats a physical one, regardless of source order.
 * - `coveredLonghands` lists what a shorthand resets, so a later override can
 *   null out earlier longhands it supersedes.
 *
 * Physical shorthands cover physical longhands only (`padding` does not cover
 * `paddingBlock`); logical shorthands cover logical longhands only.
 *
 * Property names are camelCase, as used in style objects. No imports, and no
 * top-level work: the table is built on first use. That saves start-up CPU, not
 * bytes, for `mergeProps` / `combine` users, who import this module to fold
 * handles; only bundles that import neither drop it.
 */

export type PropertyTier = 1 | 2 | 3 | 4 | 5 | 6;

const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;
const CORNERS = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'] as const;

function sided(prefix: string, suffix = ''): string[] {
  return SIDES.map((s) => `${prefix}${s}${suffix}`);
}

function borderSide(side: string): readonly [string, readonly string[]] {
  return [`border${side}`, [`border${side}Width`, `border${side}Style`, `border${side}Color`]];
}

/**
 * Direct children only; transitive coverage is derived below. Built on first
 * use: bundlers cannot prove the spreads and helper calls pure, so a top-level
 * table would survive tree-shaking even in `cx`-only bundles.
 */
function buildChildren(): Record<string, readonly string[]> {
  return {
    // Physical
    border: [
      'borderWidth',
      'borderStyle',
      'borderColor',
      ...SIDES.map((s) => `border${s}`),
      'borderImage',
    ],
    borderWidth: sided('border', 'Width'),
    borderStyle: sided('border', 'Style'),
    borderColor: sided('border', 'Color'),
    ...Object.fromEntries(SIDES.map((s) => borderSide(s))),
    borderImage: [
      'borderImageSource',
      'borderImageSlice',
      'borderImageWidth',
      'borderImageOutset',
      'borderImageRepeat',
    ],
    borderRadius: CORNERS.map((c) => `border${c}Radius`),
    margin: sided('margin'),
    padding: sided('padding'),
    inset: ['top', 'right', 'bottom', 'left'],
    scrollMargin: sided('scrollMargin'),
    scrollPadding: sided('scrollPadding'),
    gap: ['rowGap', 'columnGap'],
    overflow: ['overflowX', 'overflowY'],
    outline: ['outlineWidth', 'outlineStyle', 'outlineColor'],
    background: [
      'backgroundColor',
      'backgroundImage',
      'backgroundPosition',
      'backgroundSize',
      'backgroundRepeat',
      'backgroundOrigin',
      'backgroundClip',
      'backgroundAttachment',
    ],
    backgroundPosition: ['backgroundPositionX', 'backgroundPositionY'],
    font: [
      'fontStyle',
      'fontVariant',
      'fontWeight',
      'fontStretch',
      'fontSize',
      'lineHeight',
      'fontFamily',
      'fontSizeAdjust',
      'fontKerning',
      'fontFeatureSettings',
      'fontLanguageOverride',
      'fontOpticalSizing',
      'fontVariationSettings',
    ],
    fontVariant: [
      'fontVariantAlternates',
      'fontVariantCaps',
      'fontVariantEastAsian',
      'fontVariantEmoji',
      'fontVariantLigatures',
      'fontVariantNumeric',
      'fontVariantPosition',
    ],
    animation: [
      'animationName',
      'animationDuration',
      'animationTimingFunction',
      'animationDelay',
      'animationIterationCount',
      'animationDirection',
      'animationFillMode',
      'animationPlayState',
      'animationTimeline',
      'animationRange',
    ],
    animationRange: ['animationRangeStart', 'animationRangeEnd'],
    transition: [
      'transitionProperty',
      'transitionDuration',
      'transitionTimingFunction',
      'transitionDelay',
      'transitionBehavior',
    ],
    flex: ['flexGrow', 'flexShrink', 'flexBasis'],
    flexFlow: ['flexDirection', 'flexWrap'],
    grid: ['gridTemplate', 'gridAutoFlow', 'gridAutoRows', 'gridAutoColumns'],
    gridTemplate: ['gridTemplateRows', 'gridTemplateColumns', 'gridTemplateAreas'],
    gridArea: ['gridRow', 'gridColumn'],
    gridRow: ['gridRowStart', 'gridRowEnd'],
    gridColumn: ['gridColumnStart', 'gridColumnEnd'],
    placeContent: ['alignContent', 'justifyContent'],
    placeItems: ['alignItems', 'justifyItems'],
    placeSelf: ['alignSelf', 'justifySelf'],
    columns: ['columnWidth', 'columnCount'],
    columnRule: ['columnRuleWidth', 'columnRuleStyle', 'columnRuleColor'],
    listStyle: ['listStylePosition', 'listStyleImage', 'listStyleType'],
    textDecoration: [
      'textDecorationLine',
      'textDecorationStyle',
      'textDecorationColor',
      'textDecorationThickness',
    ],
    textEmphasis: ['textEmphasisStyle', 'textEmphasisColor'],
    textWrap: ['textWrapMode', 'textWrapStyle'],
    // Overlaps `textWrap` on `textWrapMode`; see `isUnsplitOverlap`.
    whiteSpace: ['whiteSpaceCollapse', 'textWrapMode'],
    overscrollBehavior: ['overscrollBehaviorX', 'overscrollBehaviorY'],
    fontSynthesis: [
      'fontSynthesisWeight',
      'fontSynthesisStyle',
      'fontSynthesisSmallCaps',
      'fontSynthesisPosition',
    ],
    mask: [
      'maskImage',
      'maskMode',
      'maskRepeat',
      'maskPosition',
      'maskClip',
      'maskOrigin',
      'maskSize',
      'maskComposite',
    ],
    maskBorder: [
      'maskBorderSource',
      'maskBorderMode',
      'maskBorderSlice',
      'maskBorderWidth',
      'maskBorderOutset',
      'maskBorderRepeat',
    ],
    offset: ['offsetPosition', 'offsetPath', 'offsetDistance', 'offsetRotate', 'offsetAnchor'],
    container: ['containerName', 'containerType'],
    containIntrinsicSize: ['containIntrinsicWidth', 'containIntrinsicHeight'],
    WebkitTextStroke: ['WebkitTextStrokeWidth', 'WebkitTextStrokeColor'],
    scrollTimeline: ['scrollTimelineName', 'scrollTimelineAxis'],
    viewTimeline: ['viewTimelineName', 'viewTimelineAxis', 'viewTimelineInset'],
    textBox: ['textBoxTrim', 'textBoxEdge'],
    positionTry: ['positionTryOrder', 'positionTryFallbacks'],

    // Logical
    borderBlock: [
      'borderBlockStart',
      'borderBlockEnd',
      'borderBlockWidth',
      'borderBlockStyle',
      'borderBlockColor',
    ],
    borderInline: [
      'borderInlineStart',
      'borderInlineEnd',
      'borderInlineWidth',
      'borderInlineStyle',
      'borderInlineColor',
    ],
    ...Object.fromEntries(
      ['Block', 'Inline'].flatMap((axis) => [
        ...['Start', 'End'].map((edge) => borderSide(`${axis}${edge}`)),
        ...['Width', 'Style', 'Color'].map(
          (p) => [`border${axis}${p}`, [`border${axis}Start${p}`, `border${axis}End${p}`]] as const,
        ),
        ...['margin', 'padding', 'inset', 'scrollMargin', 'scrollPadding'].map(
          (p) => [`${p}${axis}`, [`${p}${axis}Start`, `${p}${axis}End`]] as const,
        ),
      ]),
    ),
  };
}

let directChildren: Record<string, readonly string[]> | undefined;

function table(): Record<string, readonly string[]> {
  return (directChildren ??= buildChildren());
}

/**
 * Four-sided box shorthands that sit at the lowest tier even though their
 * children are all longhands: they must lose to every side-specific property.
 */
const BOX_SHORTHANDS: ReadonlySet<string> = new Set([
  'margin',
  'padding',
  'inset',
  'scrollMargin',
  'scrollPadding',
]);

const LOGICAL_RE = /Block|Inline|^(block|inline)Size$|^border(Start|End)(Start|End)Radius$/;

function isLogical(property: string): boolean {
  return LOGICAL_RE.test(property);
}

/** Own keys only, so `constructor`, `__proto__`, ... are unknown longhands. */
function childrenOf(property: string): readonly string[] | undefined {
  const children = table();
  return Object.prototype.hasOwnProperty.call(children, property) ? children[property] : undefined;
}

function hasShorthandChild(property: string): boolean {
  const children = childrenOf(property);
  return !!children && children.some((c) => childrenOf(c) !== undefined);
}

/**
 * Same-tier shorthands that overlap without either covering the other and that
 * `sx()` cannot split: `whiteSpace` and `textWrap` both set `textWrapMode`, and
 * splitting either would emit newer longhands than the author wrote. The fold
 * settles them like an unsplit border triad: a later one drops the earlier one.
 */
export function isUnsplitOverlap(property: string): boolean {
  return property === 'whiteSpace' || property === 'textWrap';
}

const tierCache = new Map<string, PropertyTier>();

/**
 * Specificity tier for an override of `property`; higher wins.
 * 1-3 physical (shorthand-of-shorthands, shorthand, longhand), 4-6 logical.
 * Unknown properties are treated as physical longhands (tier 3).
 */
export function propertyTier(property: string): PropertyTier {
  const cached = tierCache.get(property);
  if (cached) return cached;
  const logical = isLogical(property);
  const base = logical ? 3 : 0;
  let tier: PropertyTier;
  if (childrenOf(property) === undefined) {
    tier = (base + 3) as PropertyTier;
  } else if (hasShorthandChild(property) || BOX_SHORTHANDS.has(property)) {
    tier = (base + 1) as PropertyTier;
  } else {
    tier = (base + 2) as PropertyTier;
  }
  tierCache.set(property, tier);
  return tier;
}

const coverCache = new Map<string, readonly string[]>();

/**
 * Every property that setting `property` resets, transitively. `[]` for
 * longhands and unknown properties.
 */
export function coveredLonghands(property: string): readonly string[] {
  const cached = coverCache.get(property);
  if (cached) return cached;
  const out = new Set<string>();
  const visit = (p: string) => {
    for (const child of childrenOf(p) ?? []) {
      if (out.has(child)) continue;
      out.add(child);
      visit(child);
    }
  };
  visit(property);
  const result = [...out];
  coverCache.set(property, result);
  return result;
}

/** Every shorthand the table knows. Exposed for invariant tests. */
export function shorthandProperties(): readonly string[] {
  return Object.keys(table());
}
