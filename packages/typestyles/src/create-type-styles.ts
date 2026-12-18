import type { ClassNamingConfig } from './class-naming';
import { createGlobal } from './create-global';
import type { GlobalApiLayered, GlobalApiUnlayered } from './create-global';
import { createStyles } from './styles';
import type { ComponentRegistryApi, RecipeFn, StylesApi } from './styles';
import type { CSSProperties, StyleUtils } from './types';
import type { BreakpointsConfig } from './breakpoints';
import type { ColorModeMap } from './color-modes';
import { createTokens } from './tokens';
import type { TokensApi } from './tokens';
import type { CascadeLayersObjectInput } from './layers';
import type { OverrideFn } from './override';
import { createThemeTokenContext } from './theme-token-context';
import { getComponentMeta } from './component-meta';
import { devDiagnosticsEnabled } from '#sheet';
import type { ScopeOptions } from './scope';
import type { StylesPropertyFn } from './types';
import type { ContainerNameRef } from './container';
import type { BreakpointMediaFn, MediaFn } from './media';
import { createSxFn } from './sx';
import type { SxFn } from './sx-types';

type NamingPartial = Partial<Omit<ClassNamingConfig, 'cascadeLayers' | 'styleLayer'>> & {
  breakpoints?: BreakpointsConfig;
  colorModes?: ColorModeMap;
};

/**
 * Nested cascade-layer config for {@link createTypeStyles}.
 * `token` and `style` defaults are required so call sites rarely repeat `{ layer }`.
 */
export type TypeStylesLayersConfig<L extends string = string> = {
  readonly order: readonly [L, ...L[]];
  /** Default `@layer` for `:root` / theme token CSS. */
  readonly token: L;
  /** Default `@layer` for `style` / `recipe` / `hash`. */
  readonly style: L;
  /** Default `@layer` for `global.rule` / `global.rules` / `global.apply`. */
  readonly global?: L;
  readonly prependFrameworkLayers?: readonly string[];
};

/** `L` is the cascade-layer name union. Unlayered factories omit the options argument. */
export type StyleFn<L extends string | undefined = undefined> = [L] extends [undefined]
  ? (name: string, properties: CSSProperties) => string
  : (name: string, properties: CSSProperties, options?: { readonly layer?: L & string }) => string;

/**
 * Deterministic hashed class from a style object (was `styles.hashClass`).
 * When `L` is a layer-name union, `{ layer }` must be one of those names.
 */
export type HashFn<L extends string | undefined = undefined> = [L] extends [undefined]
  ? (properties: CSSProperties, options?: { readonly label?: string }) => string
  : (
      properties: CSSProperties,
      options?: { readonly label?: string; readonly layer?: L & string },
    ) => string;

/** Flat public surface returned by {@link createTypeStyles}. */
export type TypeStylesApi<
  Recipe = RecipeFn,
  L extends string | undefined = undefined,
  B extends object = Record<never, never>,
  Rec extends object = Record<never, never>,
> = ComponentRegistryApi & {
  readonly classNaming: Readonly<ClassNamingConfig>;
  /** Create a single named class (was `styles.class`). */
  style: StyleFn<L>;
  /** Deterministic hashed class from a style object (was `styles.hashClass`). */
  hash: HashFn<L>;
  /**
   * Override handles for `mergeProps` / `combine`, one per named entry. Rules are always
   * unlayered and outrank recipe styles, so a later handle wins per property, with one
   * exception by design: a logical property (`marginBlockStart`) beats its physical twin
   * (`marginTop`) whatever the order. An `!important` value also beats later normal ones, as
   * in CSS. Type a component's override prop with `Styles<Allowed>` or
   * `StylesWithout<Disallowed>`.
   *
   * @example
   * ```ts
   * const local = sx({ flush: { marginBlock: 0 } });
   * <Button sx={local.flush} />;
   * ```
   */
  sx: SxFn;
  /**
   * Multi-variant / slot recipe (was `styles.component`). Attribute mode returns
   * `{ className, attrs, props }` for dimensioned and slot recipes. Layered factories
   * accept a `{ layer }` override on top of the `layers.style` default.
   */
  recipe: Recipe;
  tokens: TokensApi<Record<string, never>, B, Rec>;
  /**
   * Tell this instance which token refs are built in (typically the root `tokens.declare()`
   * result), so `ctx.tokens` in `createTheme({ components })` factories is fully typed. Runtime
   * no-op returning the same instance: declare first (the refs need the instance), then call this.
   *
   * @example
   * ```ts
   * const base = createTypeStyles({ scopeId: 'ui' });
   * export const designTokens = base.tokens.declare(schema);
   * export const typestyles = base.withTokenRefs(designTokens);
   * ```
   */
  withTokenRefs: <Refs extends object>(refs: Refs) => TypeStylesApi<Recipe, L, Refs, Rec>;
  /**
   * Tell this instance which recipes exist, keyed by recipe `name` (its namespace), so `components`
   * in `createTheme` / `Theme.override` is closed to those names and each entry is typed against its
   * recipe's slots, axes and vars. Runtime no-op returning the same instance (in development it
   * warns when a key is not the recipe's own name).
   *
   * @example
   * ```ts
   * export const button = typestyles.recipe({ name: 'button', … });
   * export const themed = typestyles.withRecipes({ button, card });
   * themed.tokens.createTheme({ name: 'x', components: { button: { styles: { base: {} } } } });
   * ```
   */
  withRecipes: <Recipes extends object>(recipes: Recipes) => TypeStylesApi<Recipe, L, B, Recipes>;
  global: GlobalApiUnlayered | GlobalApiLayered;
  compose: StylesApi['compose'];
  override: [L] extends [undefined] ? OverrideFn<string, B> : OverrideFn<L & string, B>;
  scope: (opts: ScopeOptions, className: string, overrides: CSSProperties) => void;
  property: StylesPropertyFn;
  container: StylesApi['container'];
  containerRef: (label: string) => ContainerNameRef;
  supports: StylesApi['supports'];
  atRuleBlock: StylesApi['atRuleBlock'];
  when: StylesApi['when'];
  breakpoint: BreakpointMediaFn;
  media: MediaFn;
  has: StylesApi['has'];
  is: StylesApi['is'];
  where: StylesApi['where'];
};

type CreateTypeStylesOptionsBase = NamingPartial & {
  utils?: StyleUtils;
  mode?: ClassNamingConfig['mode'];
  /**
   * HTML attribute for automatic dark fallbacks of token values that cannot compile
   * to `light-dark()`. Default: `"data-color-mode"`.
   */
  colorModeAttribute?: string;
};

function cascadeInputFromLayers(
  layers:
    | TypeStylesLayersConfig
    | (CascadeLayersObjectInput & { token: string; style: string; global?: string }),
): CascadeLayersObjectInput {
  return {
    order: layers.order,
    prependFrameworkLayers: layers.prependFrameworkLayers,
  };
}

function buildStyleFn(
  styles: StylesApi | StylesApiWithLayersLoose,
): (name: string, properties: CSSProperties, options?: { layer?: string }) => string {
  return (name, properties, options) => {
    if (styles.classNaming.cascadeLayers) {
      return (styles as StylesApiWithLayersLoose).class(name, properties, options);
    }
    return styles.class(name, properties);
  };
}

function buildHashFn(
  styles: StylesApi | StylesApiWithLayersLoose,
): (properties: CSSProperties, options?: { label?: string; layer?: string }) => string {
  return (properties, options) => {
    if (styles.classNaming.cascadeLayers) {
      return (styles as StylesApiWithLayersLoose).hashClass(properties, options);
    }
    return styles.hashClass(properties, options?.label);
  };
}

/** Minimal layered surface so we can forward `{ layer }` without importing the full layered type. */
type StylesApiWithLayersLoose = Omit<StylesApi, 'class' | 'hashClass'> & {
  class: (name: string, properties: CSSProperties, options?: { layer?: string }) => string;
  hashClass: (properties: CSSProperties, options?: { label?: string; layer?: string }) => string;
};

function flattenTypeStylesApi<Recipe = unknown>(
  // oxlint-disable-next-line @typescript-eslint/no-explicit-any
  styles: any,
  tokens: TokensApi,
  global: GlobalApiUnlayered | GlobalApiLayered,
): TypeStylesApi<Recipe> {
  const s = styles as ComponentRegistryApi & {
    classNaming: ClassNamingConfig;
    component: StylesApi['component'];
    compose: StylesApi['compose'];
    override: OverrideFn;
    scope: TypeStylesApi['scope'];
    property: StylesPropertyFn;
    container: TypeStylesApi['container'];
    containerRef: TypeStylesApi['containerRef'];
    supports: TypeStylesApi['supports'];
    atRuleBlock: TypeStylesApi['atRuleBlock'];
    when: TypeStylesApi['when'];
    breakpoint: BreakpointMediaFn;
    media: MediaFn;
    has: TypeStylesApi['has'];
    is: TypeStylesApi['is'];
    where: TypeStylesApi['where'];
  };
  const api: TypeStylesApi<Recipe> = {
    classNaming: s.classNaming,
    style: buildStyleFn(s as StylesApi),
    hash: buildHashFn(s as StylesApi),
    sx: createSxFn(s.classNaming) as SxFn,
    recipe: s.component as unknown as Recipe,
    tokens,
    global,
    compose: s.compose,
    override: ((input: { recipe?: { vars?: object }; styles?: unknown }) => {
      if (input && typeof input.styles === 'function') {
        const tokenContext = createThemeTokenContext((namespace: string) => tokens.use(namespace));
        return s.override({
          ...input,
          styles: (
            input.styles as (ctx: { vars: object; tokens: object }) => Record<string, unknown>
          )({
            vars: input.recipe?.vars ?? {},
            tokens: tokenContext,
          }),
        } as Parameters<OverrideFn>[0]);
      }
      return s.override(input as Parameters<OverrideFn>[0]);
    }) as OverrideFn,
    scope: s.scope,
    property: s.property,
    container: s.container,
    containerRef: s.containerRef,
    supports: s.supports,
    atRuleBlock: s.atRuleBlock,
    when: s.when,
    breakpoint: s.breakpoint,
    media: s.media,
    has: s.has,
    is: s.is,
    where: s.where,
    getComponent: s.getComponent.bind(s),
    getThemeableComponents: s.getThemeableComponents.bind(s),
    listComponentNamespaces: s.listComponentNamespaces.bind(s),
    // Type-level only: returns this same instance with its built-in token refs recorded.
    withTokenRefs: (() => api) as unknown as TypeStylesApi<Recipe>['withTokenRefs'],
    // Type-level only (plus a dev check that each key is the recipe's own namespace).
    withRecipes: ((recipes: Record<string, object>) => {
      if (devDiagnosticsEnabled()) {
        for (const [key, handle] of Object.entries(recipes ?? {})) {
          const namespace = getComponentMeta(handle)?.namespace;
          if (namespace !== undefined && namespace !== key) {
            console.warn(
              `[typestyles] withRecipes: key "${key}" is recipe "${namespace}". ` +
                `Keys must be the recipe name, because theme \`components\` match recipes by name.`,
            );
          }
        }
      }
      return api;
    }) as unknown as TypeStylesApi<Recipe>['withRecipes'],
  };
  return api;
}

/** Unified factory: one `scopeId`, shared cascade layer stack, flat public surface. */
export function createTypeStyles<const L extends string>(
  options: CreateTypeStylesOptionsBase & { layers: TypeStylesLayersConfig<L> },
): TypeStylesApi<RecipeFn<L, 'optional'>, L>;

export function createTypeStyles(options?: CreateTypeStylesOptionsBase): TypeStylesApi<RecipeFn>;

export function createTypeStyles(
  options: CreateTypeStylesOptionsBase & { layers?: TypeStylesLayersConfig } = {},
): TypeStylesApi<unknown> {
  const { layers, utils, colorModeAttribute, ...rest } = options;

  if (layers != null) {
    if (layers.token == null || layers.token === '') {
      throw new Error(
        '[typestyles] `createTypeStyles({ layers })` requires `layers.token` — the default `@layer` for `:root` and theme CSS.',
      );
    }
    if (layers.style == null || layers.style === '') {
      throw new Error(
        '[typestyles] `createTypeStyles({ layers })` requires `layers.style` — the default `@layer` for `style` / `recipe`.',
      );
    }
    const cascade = cascadeInputFromLayers(layers);
    const styles =
      utils !== undefined
        ? createStyles({
            ...rest,
            layers: cascade,
            tokenLayer: layers.token,
            styleLayer: layers.style,
            utils,
          })
        : createStyles({
            ...rest,
            layers: cascade,
            tokenLayer: layers.token,
            styleLayer: layers.style,
          });
    const tokens = createTokens({
      scopeId: rest.scopeId,
      layers: cascade,
      tokenLayer: layers.token,
      colorModes: rest.colorModes,
      colorModeAttribute,
      themeStyles: styles,
    });
    const global = createGlobal({
      layers: cascade,
      scopeId: rest.scopeId,
      globalLayer: layers.global,
      breakpoints: rest.breakpoints,
    });
    return flattenTypeStylesApi(styles, tokens, global);
  }

  const styles = utils !== undefined ? createStyles({ ...rest, utils }) : createStyles(rest);
  const tokens = createTokens({
    scopeId: rest.scopeId,
    colorModes: rest.colorModes,
    colorModeAttribute,
    themeStyles: styles,
  });
  const global = createGlobal({ scopeId: rest.scopeId, breakpoints: rest.breakpoints });
  return flattenTypeStylesApi(styles, tokens, global);
}
