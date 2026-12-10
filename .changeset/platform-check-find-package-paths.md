---
'@simbo/platform-check': patch
---

Find the checked packages with `findPackagePaths()` from
`@simbo/monorepo-utils`.

- The root and, in a monorepo, all workspaces are read as before, and packages
  without a `package.json` are still skipped.
- `resolveRoot()` stays public API and is unchanged.
