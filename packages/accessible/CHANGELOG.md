# @simbo/accessible

## 3.2.0

### Minor Changes

- c9005b5: Add `getPathType()` to get the type of a path with a single `lstat`.

  - It returns `'file'`, `'directory'`, `'symlink'`, `'fifo'`, `'socket'`,
    `'block-device'`, `'character-device'`, or `'unknown'`, exported as the type
    `PathType`.
  - Like `isSymbolicLink()`, it does not follow the last path component; links
    in parent directories and before a trailing slash are followed.
  - A trailing slash after a file is a missing path (`ENOTDIR`), like `test -e`.
  - It returns `undefined` only for a missing path (`ENOENT`, `ENOTDIR`) and
    rethrows every other error, such as `EACCES`, unlike the other checks.
  - The package description and keywords mention type and link detection.

## 3.1.0

### Minor Changes

- 72bc537: Add `isSymbolicLink()` to detect symbolic links without following
  them.

  - It is `true` for links to files and directories and for broken links.
  - It is `false` for missing paths and for anything that is not a link.
  - Only the last path component is checked; links in parent directories and
    before a trailing slash are followed.
  - The README notes that all other checks follow symbolic links.

## 3.0.1

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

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

## 2.0.1

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.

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

## 1.0.1

### Patch Changes

- aeaa010: update readme

## 1.0.0

### Major Changes

- cc9dd53: Initial Release
