# @simbo/monorepo-utils

## 5.0.2

### Patch Changes

- @simbo/find-up-package@4.0.2

## 5.0.1

### Patch Changes

- @simbo/find-up-package@4.0.1

## 5.0.0

### Major Changes

- d9fa170: Remove `readWorkspaces()` and `getWorkspacePaths()` in favor of
  `readPackages()` and `findPackagePaths()`.

  - With `requireMonorepo: true`, `readPackages()` reads the same workspaces in
    the same order, adds `isRoot`, and rejects outside of a monorepo like
    `readWorkspaces()`.
  - With `requireMonorepo: true`, `findPackagePaths()` returns the
    `relativePath` and the `absolutePath` of each workspace.
  - The types `ReadWorkspacesOptions` and `GetWorkspacePathsOptions` are
    removed.
  - The README describes the migration in "Migrating from 4.x".

### Minor Changes

- d9fa170: Add `displayPath()` to show a path relative to the root for display.

  - The root, whose relative path is an empty string, is shown as `.`.
  - Other paths are returned unchanged.

- d9fa170: Add `findPackagePaths()` and `readPackages()` to find or read the
  packages of a monorepo or a single package in one call.

  - `findPackagePaths()` returns the root as by `findPackageRoot()` and the
    `relativePath`, `absolutePath`, and `isRoot` of each package, without
    reading any manifest.
  - In a monorepo, the packages are its workspaces, sorted by path; with
    `includeRoot`, the root package comes first. Outside of a monorepo, they are
    only the nearest package. A root that is also a workspace is listed once.
  - `readPackages()` reads the `WorkspaceMetadata` of these packages
    concurrently, adds `isRoot`, and reports every package that cannot be read
    in one error.
  - Both return `undefined` if no monorepo and no package contains the working
    directory. With `requireMonorepo`, both reject outside of a monorepo before
    anything is read.
  - `@simbo/plural` is a new dependency for the error messages.

### Patch Changes

- d9fa170: Name the root as `.` in the error messages of
  `getWorkspaceMetadata()`.

  - Before, a message for the root showed an empty path, such as
    `Invalid package.json at : version is required`.

## 4.1.0

### Minor Changes

- 8230927: Add `findPackageRoot()` to find the root of a monorepo or, outside of
  one, the nearest package.

  - It returns the absolute `path` and whether it is a `monorepo` root, or
    `undefined` if no monorepo and no package contains the working directory.
  - The nearest package is found by `@simbo/find-up-package`, which is a new
    dependency.

## 4.0.8

### Patch Changes

- Updated dependencies [df6192a]
  - @simbo/package-json@2.3.1
  - @simbo/stringify-error@3.1.0

## 4.0.7

### Patch Changes

- Updated dependencies [4e9a630]
  - @simbo/package-json@2.3.0

## 4.0.6

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/package-json@2.2.2
  - @simbo/stringify-error@3.1.0

## 4.0.5

### Patch Changes

- Updated dependencies [88627da]
  - @simbo/package-json@2.2.1

## 4.0.4

### Patch Changes

- b19dfba: Move types into type files so that they can be imported on their own.

  - The package entry points export the same types as before.
  - Modules that need only a type import it from its type file with
    `import type`.

## 4.0.3

### Patch Changes

- Updated dependencies [3128ab2]
  - @simbo/package-json@2.2.0

## 4.0.2

### Patch Changes

- Updated dependencies [209dc05]
- Updated dependencies [209dc05]
  - @simbo/stringify-error@3.1.0
  - @simbo/package-json@2.1.1

## 4.0.1

### Patch Changes

- Updated dependencies [5a6906f]
- Updated dependencies [5a6906f]
  - @simbo/package-json@2.1.0

## 4.0.0

### Major Changes

- 17dfaec: Find the monorepo and its workspaces with `@manypkg/get-packages`.

  - Workspaces of npm, pnpm, Yarn, Bun, Lerna, and Rush monorepos are detected.
  - `workingDir` can be any directory inside the monorepo; the root is searched
    upward from it, and paths are relative to the root.
  - `getWorkspacePatterns()` is removed, and `getWorkspacePaths()` no longer
    accepts `patterns`.
  - `getPackagePathByName()` no longer accepts `concurrency` and `failOnError`,
    and rejects if a workspace manifest cannot be read.
  - Replace `globby`, `yaml`, and `@simbo/accessible` with
    `@manypkg/get-packages` ^3.1.0.

  Migration: npm, Yarn, and Bun workspaces are found only next to their
  lockfile, and pnpm workspaces only with a root `package.json`. Workspace
  directories listed in `.gitignore` are now included, and directories that
  start with a dot are no longer included. Remove the dropped options and
  replace `getWorkspacePatterns()` with `getWorkspacePaths()`. See "Migrating
  from 3.x" in the README.

### Minor Changes

- 17dfaec: Add `findMonorepoRoot()` to find the root of the monorepo that
  contains a directory.

  - It searches the directory and its parents for a workspace configuration and
    works in Git worktrees and for monorepos inside other repositories.
  - It returns `undefined` if no monorepo contains the directory.

### Patch Changes

- 17dfaec: Read workspaces concurrently with `p-map` ^7.1.1 instead of
  `p-queue`.

  - `readWorkspaces()` reads every workspace and reports all that fail, in the
    order of the workspaces, instead of stopping at the first failure.
  - An invalid `concurrency` is rejected by `p-map` with a `TypeError`.

## 3.0.1

### Patch Changes

- 3d93303: Read `pnpm-workspace.yaml` when a bundler exposes `yaml` only as a
  default export.

  - `getWorkspacePatterns()` falls back to the default export of `yaml` when the
    dynamic import provides no named `parse` export, as some bundler setups do
    for CommonJS packages.
  - `yaml` is still loaded only when a `pnpm-workspace.yaml` is read.

## 3.0.0

### Major Changes

- 19c8dc1: Require Node.js ^24.15.0 || >=26.0.0 across all packages, as Node.js
  22 reaches its end of life on 2027-04-30.

  - Remove `^22.22.2` from `engines.node` in every package.
  - Update the requirements in the package READMEs.

  Node.js 22 is no longer supported. Upgrade to Node.js ^24.15.0 or >=26.0.0
  before updating these packages.

### Patch Changes

- 19c8dc1: Point the `repository` field of the manifest to the workspace folder.

  - `repository` uses the object form with `type`, `url`, and `directory`, so
    npm links the package folder and resolves relative links in the README from
    there.
  - `packages-changelog` gets the field for the first time.

- Updated dependencies [19c8dc1]
- Updated dependencies [19c8dc1]
  - @simbo/accessible@3.0.0
  - @simbo/package-json@2.0.0
  - @simbo/stringify-error@3.0.0

## 2.0.3

### Patch Changes

- 2bf4f7d: Read the title of a workspace README as plain text.

  - `title` of the workspace metadata drops images and HTML tags, keeps only the
    text of links, and removes emphasis, strong emphasis, strikethrough, inline
    code, and a closing sequence of `#`. Escaped characters stay as they are
    written, and whitespace is collapsed.

  - A README whose H1 holds no text, such as one of images only, fails like a
    README without an H1.

## 2.0.2

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- 3982c1d: Update `p-queue` to ^10.0.0 and adapt to its queue behavior.

  - `getPackagePathByName()` no longer fails with `failOnError` after finding
    the package.
  - `readWorkspaces()` reports only the workspaces that failed.
  - Both functions reject a `concurrency` that is not a positive integer or
    `Infinity` with a `TypeError`.

- Updated dependencies [6f304e0]
  - @simbo/accessible@2.0.1
  - @simbo/package-json@1.0.1
  - @simbo/stringify-error@2.0.1

## 2.0.1

### Patch Changes

- e235985: Update `p-queue` to ^9.3.5.
- @simbo/accessible@2.0.0
  - @simbo/package-json@1.0.0
  - @simbo/stringify-error@2.0.0

## 2.0.0

### Major Changes

- 2ded9ff: Require Node.js ^22.22.2 || ^24.15.0 || >=26.0.0 across all packages
  to align with the runtime requirements of the updated dependencies. Node.js
  20, 21, 23 and 25, as well as earlier Node.js 22 and 24 releases, are no
  longer supported. Upgrade to a supported Node.js version before updating these
  packages.

### Patch Changes

- 2ded9ff: Update documentation links from `simbo.codes` to `simbo.de`,
  including the package READMEs and generated package list.
- 2ded9ff: Document the shared Node.js requirements and updated peer
  dependencies. Correct API documentation links, installation and usage
  examples, and repository development instructions. Clarify string count
  conversion, literal replacements and import metadata fallbacks.
- 2ded9ff: Preserve the original error as `cause` when wrapping read or command
  failures.
- 2ded9ff: Update runtime dependencies: Yoctocolors to ^2.2.0, Zod to ^4.6.5,
  Globby to ^16.2.4, PQueue to ^9.3.3, YAML to ^2.9.1 and `type-fest` to ^5.10.0
  in the packages that use them.
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
  - @simbo/accessible@2.0.0
  - @simbo/package-json@1.0.0
  - @simbo/stringify-error@2.0.0

## 1.0.6

### Patch Changes

- 39c0ab9: fix pnpm workspace dependencies
  - @simbo/accessible@1.0.1
  - @simbo/package-json@0.1.3
  - @simbo/stringify-error@1.0.2

## 1.0.5

### Patch Changes

- faa5cdc: upgrade dependencies
  - @simbo/accessible@1.0.1
  - @simbo/package-json@0.1.3
  - @simbo/stringify-error@1.0.2

## 1.0.4

### Patch Changes

- 033b8b5: add `getPackagePathByName`

## 1.0.3

### Patch Changes

- 6457f71: upgrade dependencies
- Updated dependencies [6457f71]
  - @simbo/package-json@0.1.3
  - @simbo/accessible@1.0.1
  - @simbo/stringify-error@1.0.2

## 1.0.2

### Patch Changes

- db186da: update readme regarding related packages
- Updated dependencies [aeaa010]
  - @simbo/accessible@1.0.1
  - @simbo/package-json@0.1.2
  - @simbo/stringify-error@1.0.2

## 1.0.1

### Patch Changes

- Updated dependencies [6639b0f]
  - @simbo/stringify-error@1.0.1
  - @simbo/package-json@0.1.1

## 1.0.0

### Major Changes

- 2ec260c: Initial Release
