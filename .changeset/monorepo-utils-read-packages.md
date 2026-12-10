---
'@simbo/monorepo-utils': minor
---

Add `findPackagePaths()` and `readPackages()` to find or read the packages of a
monorepo or a single package in one call.

- `findPackagePaths()` returns the root as by `findPackageRoot()` and the
  `relativePath`, `absolutePath`, and `isRoot` of each package, without reading
  any manifest.
- In a monorepo, the packages are its workspaces, sorted by path; with
  `includeRoot`, the root package comes first. Outside of a monorepo, they are
  only the nearest package. A root that is also a workspace is listed once.
- `readPackages()` reads the `WorkspaceMetadata` of these packages concurrently,
  adds `isRoot`, and reports every package that cannot be read in one error.
- Both return `undefined` if no monorepo and no package contains the working
  directory. With `requireMonorepo`, both reject outside of a monorepo before
  anything is read.
- `@simbo/plural` is a new dependency for the error messages.
