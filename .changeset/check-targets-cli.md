---
'packages-changelog': patch
---

Run the target check with `@simbo/target-config-check-cli` instead of the
repository script `scripts/check-targets.js`.

- `check:targets` runs the CLI from its build output; the Turbo task builds it
  first instead of `@simbo/monorepo-utils`.
- The check now also covers the repository root and the private workspaces; all
  of them pass.
- `sideEffects` is required for every public package, not only for browser and
  universal packages; the README describes the rule.
- `scripts/check-targets.js` and its test are deleted.
