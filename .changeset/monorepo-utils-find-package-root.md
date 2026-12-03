---
'@simbo/monorepo-utils': minor
---

Add `findPackageRoot()` to find the root of a monorepo or, outside of one, the
nearest package.

- It returns the absolute `path` and whether it is a `monorepo` root, or
  `undefined` if no monorepo and no package contains the working directory.
- The nearest package is found by `@simbo/find-up-package`, which is a new
  dependency.
