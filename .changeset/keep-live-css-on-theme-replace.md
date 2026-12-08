---
'typestyles': patch
---

Creating a runtime theme (with the default `replace`) or calling `disposeTheme` no longer deletes the live CSS of other themes, styles and recipes. Under CSS Nesting every `CSSStyleRule` has a `cssRules` list, so the live-CSS cleanup treated each style rule as an empty `@media`/`@layer` group and removed it.
