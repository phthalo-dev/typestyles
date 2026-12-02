---
'typestyles': minor
---

Nested style keys follow CSS Nesting: every item of a selector list is a relative selector. Items without `&` get an implied descendant prefix (`'& .a, .b'` and `'.a, .b'` both emit `.x .a, .x .b`), and a leading combinator is placed after `&` (`'> li'` → `.x > li`). Keys starting with `.`, `#`, `:`, `*`, `>`, `+` or `~` are now recognised as nested selectors, so `'.c': { … }` no longer throws an "Unknown breakpoint" error, and `'& .a, .b'` no longer leaks a global `.b` rule. **Behavior change:** a key like `':hover'` without `&` now means a descendant (`.x :hover`), and a dev warning suggests `&:hover`.
