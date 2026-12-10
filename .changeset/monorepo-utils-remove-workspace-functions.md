---
'@simbo/monorepo-utils': major
---

Remove `readWorkspaces()` and `getWorkspacePaths()` in favor of `readPackages()`
and `findPackagePaths()`.

- With `requireMonorepo: true`, `readPackages()` reads the same workspaces in
  the same order, adds `isRoot`, and rejects outside of a monorepo like
  `readWorkspaces()`.
- With `requireMonorepo: true`, `findPackagePaths()` returns the `relativePath`
  and the `absolutePath` of each workspace.
- The types `ReadWorkspacesOptions` and `GetWorkspacePathsOptions` are removed.
- The README describes the migration in "Migrating from 4.x".
