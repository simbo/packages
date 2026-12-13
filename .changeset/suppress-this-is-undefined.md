---
'@simbo/rollup-github-actions-config': patch
---

Suppress the warning about top-level `this` rewritten to `undefined` in
`@actions/*` packages.

- The ESM builds of `@actions/core`, `@actions/exec`, `@actions/http-client`,
  `@actions/io`, `@actions/github`, and `@actions/tool-cache` contain
  TypeScript's `__awaiter` helper, which reads `this` at the top level.
- In an ES module, top-level `this` is `undefined` anyway, so the rewrite does
  not change behavior.
- The warning still shows for all other modules.
