---
'typestyles': patch
---

Creating a runtime theme (with the default `replace`), calling `disposeTheme`, and HMR invalidation no longer delete unrelated live CSS. The cleanup treated every rule with a `cssRules` list as an `@media`/`@layer` group, which under CSS Nesting includes every style rule and also `@keyframes`, and it deleted any group left empty. It now descends only into `@media`, `@supports`, `@layer`, `@container`, `@scope` and `@starting-style` blocks, and deletes a block only when it removed that block's last rule, so an intentionally empty `@layer` that sets layer order stays.
