# @simbo/find-bin

## 3.1.2

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

## 3.1.1

### Patch Changes

- b19dfba: Move types into type files so that they can be imported on their own.

  - The package entry points export the same types as before.
  - Modules that need only a type import it from its type file with
    `import type`.

## 3.1.0

### Minor Changes

- fe4e368: Replace the dependencies `execa`, `find-up`, and `@simbo/accessible`
  with `npm-run-path` and `which`.

  - Add `npm-run-path` ^6.0.0 and `which` ^7.0.0.
  - Remove `execa`, `find-up`, and `@simbo/accessible`.

- fe4e368: Look up binaries with `npm-run-path` and `which` instead of the
  system `which` command.

  - `findBin()` searches the `node_modules/.bin` directories from the working
    directory up to the root first, then the directories in `PATH`, as before.
  - The lookup no longer needs a `which` binary on the system, so it also finds
    binaries in `PATH` where none is installed.
  - A name with a path separator, such as `./bin/tool`, is resolved against the
    working directory and no longer searched in `node_modules/.bin`.
  - Relative directories in `PATH` are resolved against `process.cwd()` instead
    of the working directory.
  - A `node_modules/.bin` directory that is already in `PATH` is checked at its
    position in `PATH`.
  - Whether a file is executable is checked with its file mode instead of
    `access()`, which can differ for ACLs or `noexec` mounts.
  - On Windows, the lookup follows `PATHEXT`, which is not tested.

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

## 2.0.2

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- 760573e: Update `execa` to ^10.2.1.
- Updated dependencies [6f304e0]
  - @simbo/accessible@2.0.1

## 2.0.1

### Patch Changes

- e235985: Update `execa` to ^10.2.0.
- @simbo/accessible@2.0.0

## 2.0.0

### Major Changes

- 2ded9ff: Upgrade Execa to ^10.0.1 for running Prettier, locating executables
  and reading Git changes.

  Execa 10 requires Node.js 22 or newer, dropping Node.js 20 support for these
  packages. Upgrade the runtime before updating.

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
  - @simbo/accessible@2.0.0

## 1.0.2

### Patch Changes

- 6457f71: upgrade dependencies
  - @simbo/accessible@1.0.1

## 1.0.1

### Patch Changes

- aeaa010: update readme
- Updated dependencies [aeaa010]
  - @simbo/accessible@1.0.1

## 1.0.0

### Major Changes

- 7522b93: Initial Release

### Patch Changes

- Updated dependencies [cc9dd53]
  - @simbo/accessible@1.0.0
