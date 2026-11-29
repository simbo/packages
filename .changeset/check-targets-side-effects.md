---
'packages-changelog': patch
---

Require `sideEffects` in `browser` and `universal` workspaces.

- `check:targets` reports a `browser` or `universal` workspace without
  `sideEffects` in `package.json`; any value is accepted, since packages that
  ship CSS must list it.
- The runbook "Adding a Package" names `browserslist` and `sideEffects` and
  their position in `package.json`.
