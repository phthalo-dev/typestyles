/**
 * Legacy and vendor aliases of standard properties, for `sx()`. Two keys for one CSS
 * property would never fold, and would tie or invert in specificity, so `sx()` keys
 * every alias by its standard property.
 */

/** Rewritten: the standard property is emitted instead, and is safe in every evergreen browser. */
const REWRITE: Readonly<Record<string, string>> = {
  wordWrap: 'overflowWrap',
  gridGap: 'gap',
  gridRowGap: 'rowGap',
  gridColumnGap: 'columnGap',
  WebkitBorderRadius: 'borderRadius',
  WebkitBorderTopLeftRadius: 'borderTopLeftRadius',
  WebkitBorderTopRightRadius: 'borderTopRightRadius',
  WebkitBorderBottomRightRadius: 'borderBottomRightRadius',
  WebkitBorderBottomLeftRadius: 'borderBottomLeftRadius',
};

/**
 * Keyed by the standard property but emitted as written. Unprefixed `mask` needs
 * Chromium 120+, and `-webkit-mask-composite` takes different values from `mask-composite`,
 * so rewriting could drop or break a mask.
 */
const FOLD_ONLY: Readonly<Record<string, string>> = {
  WebkitMask: 'mask',
  WebkitMaskImage: 'maskImage',
  WebkitMaskRepeat: 'maskRepeat',
  WebkitMaskPosition: 'maskPosition',
  WebkitMaskClip: 'maskClip',
  WebkitMaskOrigin: 'maskOrigin',
  WebkitMaskSize: 'maskSize',
  WebkitMaskComposite: 'maskComposite',
};

/** Not rewritten: `break-*` takes different values (`page-break-before: always` → `break-before: page`). */
const PAGE_BREAK: Readonly<Record<string, string>> = {
  pageBreakBefore: 'breakBefore',
  pageBreakAfter: 'breakAfter',
  pageBreakInside: 'breakInside',
};

function own(table: Readonly<Record<string, string>>, key: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

export type SxAlias = {
  /** The handle key: the standard property. */
  key: string;
  /** The property to emit. */
  emit: string;
};

/** How `sx()` keys and emits `property`. Unknown properties, prefixed or not, are unchanged. */
export function resolveSxAlias(property: string): SxAlias {
  const rewrite = own(REWRITE, property);
  if (rewrite) return { key: rewrite, emit: rewrite };
  const fold = own(FOLD_ONLY, property);
  if (fold) return { key: fold, emit: property };
  return { key: property, emit: property };
}

/** The `break-*` replacement for a legacy `page-break-*` property, if it is one. */
export function pageBreakReplacement(property: string): string | undefined {
  return own(PAGE_BREAK, property);
}
