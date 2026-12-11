# @simbo/call-prettier

## 3.1.3

### Patch Changes

- Updated dependencies [c9005b5]
  - @simbo/accessible@3.2.0

## 3.1.2

### Patch Changes

- Updated dependencies [72bc537]
  - @simbo/accessible@3.1.0

## 3.1.1

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/accessible@3.0.1
  - @simbo/exec-file@1.0.2
  - @simbo/find-bin@3.1.2

## 3.1.0

### Minor Changes

- dad1eeb: Run Prettier through `@simbo/exec-file` instead of execa.

  - Prettier still runs without a shell in the working directory.
  - A failing Prettier, for example on unformatted files in `check` mode,
    rejects with an `ExecFileError` instead of an `ExecaError`; the message
    names the command and the exit code, followed by the output of Prettier.
  - The package depends on `@simbo/exec-file` instead of `execa`.

### Patch Changes

- dad1eeb: Make `disableIgnores` work.

  - `--ignore-path` and its empty value are passed as two arguments; Prettier
    ignored the single argument `--ignore-path ''` as an unknown option, so
    `.gitignore` and `.prettierignore` were still respected.

- Updated dependencies [dad1eeb]
  - @simbo/exec-file@1.0.1

## 3.0.2

### Patch Changes

- Updated dependencies [b19dfba]
  - @simbo/find-bin@3.1.1

## 3.0.1

### Patch Changes

- Updated dependencies [fe4e368]
- Updated dependencies [fe4e368]
  - @simbo/find-bin@3.1.0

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
  - @simbo/find-bin@3.0.0

## 2.0.2

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- 760573e: Update `execa` to ^10.2.1.
- Updated dependencies [6f304e0]
- Updated dependencies [760573e]
  - @simbo/accessible@2.0.1
  - @simbo/find-bin@2.0.2

## 2.0.1

### Patch Changes

- e235985: Update `execa` to ^10.2.0.
- Updated dependencies [e235985]
  - @simbo/find-bin@2.0.1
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
- Updated dependencies [2ded9ff]
  - @simbo/accessible@2.0.0
  - @simbo/find-bin@2.0.0

## 1.0.2

### Patch Changes

- Updated dependencies [6457f71]
  - @simbo/find-bin@1.0.2
  - @simbo/accessible@1.0.1

## 1.0.1

### Patch Changes

- eff2035: fix formatting of parameters passed to `execa`
- Updated dependencies [aeaa010]
  - @simbo/accessible@1.0.1
  - @simbo/find-bin@1.0.1

## 1.0.0

### Major Changes

- cd5ba10: Initial Release

### Patch Changes

- Updated dependencies [cc9dd53]
- Updated dependencies [7522b93]
  - @simbo/accessible@1.0.0
  - @simbo/find-bin@1.0.0
