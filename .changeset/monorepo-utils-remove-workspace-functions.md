---
'@simbo/monorepo-utils': major
---

Remove `readWorkspaces()` and `getWorkspacePaths()` in favor of `readPackages()`
and `findPackagePaths()`.

- `readPackages()` reads the same workspaces in the same order and adds
  `isRoot`; unlike `readWorkspaces()`, it returns the nearest package instead of
  rejecting outside of a monorepo.
- `findPackagePaths()` returns the `relativePath` and the `absolutePath` of each
  workspace.
- The types `ReadWorkspacesOptions` and `GetWorkspacePathsOptions` are removed.
- The README describes the migration in "Migrating from 4.x".
