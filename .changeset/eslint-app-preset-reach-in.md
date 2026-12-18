---
'@typestyles/eslint-plugin': minor
---

Add the `no-reach-in-selectors` rule and an `app` preset (`recommended` plus `no-reach-in-selectors`) for large apps (#401). The rule reports nested selectors whose subject is not `&`, such as `& .title`, `& > *` or a bare `.title`. Conditions on other elements stay allowed: `.dark &`, `.toggle:checked ~ &`, `&:has(> img)`.

Style-object rules now also check `recipe({ name, styles })`, `override({ styles })` and compound-variant `style` objects. They previously only read the legacy positional `recipe('name', config)` form, so `no-shorthand-longhand-conflict` may report conflicts in recipes that it used to skip.
