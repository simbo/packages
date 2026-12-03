---
'@simbo/platform-check': minor
'@simbo/platform-check-cli': patch
---

Share the root resolution and the grouping of findings between the library and
the CLI.

- `@simbo/platform-check` exports `resolveRoot({ workingDir })`: the monorepo
  root, else the nearest package, with `monorepo` telling which.
- `@simbo/platform-check` exports `groupFindings()` and the type `FindingGroup`,
  moved from the CLI.
- `@simbo/platform-check-cli` uses both and no longer depends on
  `@simbo/find-up-package` and `@simbo/monorepo-utils`.
