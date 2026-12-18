---
'typestyles': minor
---

Add `sx()` for deterministic call-site overrides (#400). `sx({ name: styleObject })` on a `createTypeStyles` instance returns handles that `mergeProps()` and `combine()` fold last-wins per property, with one exception by design: a logical property (`marginBlockStart`) beats its physical twin (`marginTop`) whatever the order. Override rules are emitted unlayered with a specificity bump, so they beat component styles regardless of cascade layers, import order or lazy-load order. Pseudo-elements merge under their own keys (`'&::before': { width }` never replaces `width`), and nested selectors that style another element (`& > span`, `& span`, `.child`, `:not(&)`) are ignored at runtime with a dev warning; the common cases are also type errors. Legacy aliases (`wordWrap`, `gridGap`, `WebkitBorderRadius`, `WebkitMask*`, …) merge under their standard property. Component props can allowlist overrides with the new `Styles<{…}>` and `StylesWithout<{…}>` types; `SxHandle` is exported too. Existing `mergeProps()` / `combine()` calls with strings and recipe results behave as before. See the new "Overrides and precedence" docs page.

`cx()` now rejects `sx` handles at the type level; pass them to `mergeProps`/`combine`.
