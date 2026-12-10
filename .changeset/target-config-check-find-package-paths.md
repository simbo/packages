---
'@simbo/target-config-check': patch
---

Find the checked packages with `findPackagePaths()` from
`@simbo/monorepo-utils`.

- The root and, in a monorepo, all workspaces are checked as before, the root
  first.
- The own merging of the root and the workspace paths is gone.
