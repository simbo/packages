---
'@simbo/monorepo-utils': minor
---

Add `readPackageManifests()` to read only the `package.json` of the packages of
a monorepo or a single package.

- It reads the packages of `findPackagePaths()` with the same options, order,
  concurrency, and error report as `readPackages()`.
- It requires only a `name`; packages without `version`, `description`, or
  README are read, too.
- It returns a `PackageManifest` per package: `name`, `version` (or
  `undefined`), `private`, `relativePath`, `absolutePath`, `folderName`,
  `isRoot`, and the `packageJson` as read.
- A `version` that is not a string and a blank `name` fail with the path of the
  package.
