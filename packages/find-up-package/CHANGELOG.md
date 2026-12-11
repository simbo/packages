# @simbo/find-up-package

## 4.0.2

### Patch Changes

- Updated dependencies [c9005b5]
  - @simbo/accessible@3.2.0

## 4.0.1

### Patch Changes

- Updated dependencies [72bc537]
  - @simbo/accessible@3.1.0

## 4.0.0

### Major Changes

- df6192a: Remove the normalization of the found `package.json`.

  - The option `normalize` is gone; `findUpPackage()` always returns the
    `package.json` as it is.
  - The types `PackageNormalized`, `PackageJsonNormalized`, `NormalizeOptions`,
    `OptionsWithNormalize` and `OptionsWithoutNormalize` are removed.
  - The dependency on `normalize-package-data` is dropped. Bundlers emitted its
    dynamic import as a chunk with `lru-cache` and the `spdx-*` data, even where
    it never ran.

  Migration: remove `normalize` from the options and replace the removed types
  with `Package` and `PackageJson`. There is no replacement for the
  normalization; validate the fields you rely on yourself.

### Patch Changes

- Updated dependencies [df6192a]
  - @simbo/package-json@2.3.1
  - @simbo/accessible@3.0.1

## 3.0.6

### Patch Changes

- Updated dependencies [4e9a630]
  - @simbo/package-json@2.3.0

## 3.0.5

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/accessible@3.0.1
  - @simbo/package-json@2.2.2

## 3.0.4

### Patch Changes

- Updated dependencies [88627da]
  - @simbo/package-json@2.2.1

## 3.0.3

### Patch Changes

- Updated dependencies [3128ab2]
  - @simbo/package-json@2.2.0

## 3.0.2

### Patch Changes

- @simbo/package-json@2.1.1

## 3.0.1

### Patch Changes

- Updated dependencies [5a6906f]
- Updated dependencies [5a6906f]
  - @simbo/package-json@2.1.0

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

## 2.0.1

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- Updated dependencies [6f304e0]
  - @simbo/accessible@2.0.1
  - @simbo/package-json@1.0.1

## 2.0.0

### Major Changes

- 2ded9ff: Upgrade `normalize-package-data` to ^9.0.0 and `type-fest` to ^5.10.0
  for package metadata normalization and types.

  The normalization dependency now requires Node.js
  `^22.22.2 || ^24.15.0 || >=26.0.0`. This also affects Clirk through its
  dependency on `@simbo/find-up-package`. Upgrade to a supported Node.js runtime
  before updating.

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
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
  - @simbo/accessible@2.0.0
  - @simbo/package-json@1.0.0

## 1.0.3

### Patch Changes

- 6457f71: upgrade dependencies
- Updated dependencies [6457f71]
  - @simbo/package-json@0.1.3
  - @simbo/accessible@1.0.1

## 1.0.2

### Patch Changes

- aeaa010: update readme
- Updated dependencies [aeaa010]
  - @simbo/accessible@1.0.1
  - @simbo/package-json@0.1.2

## 1.0.1

### Patch Changes

- @simbo/package-json@0.1.1

## 1.0.0

### Major Changes

- 3e402b7: Initial Release

### Patch Changes

- Updated dependencies [cc9dd53]
- Updated dependencies [f7eebd9]
  - @simbo/accessible@1.0.0
  - @simbo/package-json@0.1.0
