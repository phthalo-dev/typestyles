---
'typestyles': minor
---

Nested style keys follow CSS Nesting: every item of a selector list is a relative selector. Items without `&` get an implied descendant prefix (`'& .a, .b'` and `'.a, .b'` both emit `.x .a, .x .b`), and a leading combinator is placed after `&` (`'> li'` → `.x > li`). Keys starting with `.`, `#`, `:`, `*`, `>`, `+` or `~` are now recognised as nested selectors, so `'.c': { … }` no longer throws an "Unknown breakpoint" error, and `'& .a, .b'` no longer leaks a global `.b` rule. Keys starting with `:` (`':hover'`, `'::before'`) attach to the element itself like `&:hover`; use `'& :hover'` for a descendant (`:root` and `:host` are treated as ancestors). Element selectors still need `&` (`'& li'`).
