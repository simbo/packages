---
'@simbo/platform-check': patch
'@simbo/target-config-check': patch
---

Resolve the root of the checked repository with `findPackageRoot()` from
`@simbo/monorepo-utils`.

- The root is resolved as before: the monorepo root, else the nearest package at
  or above the working directory.
- `@simbo/target-config-check` no longer depends on `@simbo/find-up-package`
  directly.
