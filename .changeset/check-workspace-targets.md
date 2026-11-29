---
'packages-changelog': patch
---

Check that every workspace is configured for the environment it targets.

- `scripts/check-targets.js` derives the target `node`, `browser` or `universal`
  from `engines.node` and `browserslist` in `package.json`.
- It checks the `@simbo/tsconfig` presets, the `@simbo/eslint-config`
  configurations, the Vitest environment and the shared Browserslist
  configuration.
- The check runs as `check:targets` in `check`, `preflight` and the Checks
  workflow.
