# @simbo/package-json

## 2.3.1

### Patch Changes

- df6192a: Replace `read-pkg` and `write-package`, which depend on
  `normalize-package-data`, with a plain read and `write-json-file`.

  - `readPackageJson()` parses the file with `JSON.parse`; it never normalized.
  - `writePackageJson()` writes with `write-json-file`, which `write-package`
    used too: still atomically, creating missing directories and keeping the
    indentation and trailing newline of an existing file. Empty dependency
    objects are still removed and dependencies sorted.
  - `normalize-package-data`, `lru-cache` and the `spdx-*` data no longer reach
    the dependency tree or bundles of dependents.
  - A file with invalid JSON is rejected with the message of `JSON.parse`,
    without the code frame of `parse-json`.

- @simbo/stringify-error@3.1.0

## 2.3.0

### Minor Changes

- 4e9a630: Add `getPackageArchiveName()`, which returns the file name that
  `pnpm pack` gives the archive of a package version.

  - A scope loses its `@` and its `/` becomes `-`: `@scope/name` at `1.2.3` is
    `scope-name-1.2.3.tgz`, `name` at `1.2.3` is `name-1.2.3.tgz`.
  - Drops build metadata of the version, as `pnpm pack` does; `npm pack` keeps
    it.
  - Takes any object with `name` and `version`, such as the result of
    `readPackageJson()`, and throws a `TypeError` if one of them is not a
    non-empty string.

## 2.2.2

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- @simbo/stringify-error@3.1.0

## 2.2.1

### Patch Changes

- 88627da: Update `write-package` to ^8.0.0.

  - Users now get `deepmerge-ts` 8 instead of version 7, which is affected by a
    [security advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx).
  - `write-package` 8 requires Node.js 22, below the Node.js versions this
    package supports.

## 2.2.0

### Minor Changes

- 3128ab2: Sort `browserslist` directly after `engines` in the default key order
  of `sortPackageJson()`.

## 2.1.1

### Patch Changes

- Updated dependencies [209dc05]
- Updated dependencies [209dc05]
  - @simbo/stringify-error@3.1.0

## 2.1.0

### Minor Changes

- 5a6906f: Read package.json files with `read-pkg` instead of `JSON.parse()`.

  - The content is still returned as is, without normalization.
  - For invalid JSON, the message after `Failed to read package.json:` adds the
    code point of the unexpected character and, if the position is known, an
    excerpt of the file, and `cause` is a `JSONError` from `parse-json` instead
    of a `SyntaxError`.
  - New dependency: `read-pkg` ^10.1.0.

  Code that matches the error message beyond its prefix or checks `cause` for a
  `SyntaxError` needs an update.

- 5a6906f: Add `writePackageJson()`, `updatePackageJson()` and
  `sortPackageJson()`.

  - `writePackageJson()` writes with `write-package`: atomically, creating
    missing directories, keeping the indentation and trailing newline of an
    existing file, and using two spaces for new files unless `indent` is set.
    Empty dependency objects are removed and dependencies are sorted
    alphabetically.
  - `updatePackageJson()` reads an existing file and writes what the updater
    changes in place or returns, so it can also remove keys and replace arrays.
    It rejects if the file does not exist.
  - `sortPackageJson()` returns a sorted copy with `sort-package-json`.
    Top-level keys follow the order of the `@simbo` packages unless `sortOrder`
    is set; scripts are grouped by colons with the main script first and `pre`
    and `post` scripts next to it.
  - `writePackageJson()` and `updatePackageJson()` sort before writing with the
    `sort` option.
  - New dependencies: `write-package` ^7.2.0 and `sort-package-json` ^4.1.0.

## 2.0.0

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
  - @simbo/stringify-error@3.0.0

## 1.0.1

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- Updated dependencies [6f304e0]
  - @simbo/stringify-error@2.0.1

## 1.0.0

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
  - @simbo/stringify-error@2.0.0

## 0.1.3

### Patch Changes

- 6457f71: upgrade dependencies
  - @simbo/stringify-error@1.0.2

## 0.1.2

### Patch Changes

- aeaa010: update readme
- Updated dependencies [aeaa010]
  - @simbo/stringify-error@1.0.2

## 0.1.1

### Patch Changes

- Updated dependencies [6639b0f]
  - @simbo/stringify-error@1.0.1

## 0.1.0

### Minor Changes

- f7eebd9: Initial Release

### Patch Changes

- Updated dependencies [fcac612]
  - @simbo/stringify-error@1.0.0
