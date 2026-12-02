# @simbo/graceful-exit

## 3.0.2

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/cli-output@3.0.1
  - @simbo/stringify-error@3.1.0
  - @simbo/user-facing-error@3.1.0

## 3.0.1

### Patch Changes

- Updated dependencies [209dc05]
- Updated dependencies [209dc05]
  - @simbo/stringify-error@3.1.0
  - @simbo/user-facing-error@3.1.0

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
  - @simbo/cli-output@3.0.0
  - @simbo/stringify-error@3.0.0
  - @simbo/user-facing-error@3.0.0

## 2.0.1

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- Updated dependencies [6f304e0]
  - @simbo/cli-output@2.0.1
  - @simbo/stringify-error@2.0.1
  - @simbo/user-facing-error@2.0.1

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
- 2ded9ff: Update runtime dependencies: Yoctocolors to ^2.2.0, Zod to ^4.6.5,
  Globby to ^16.2.4, PQueue to ^9.3.3, YAML to ^2.9.1 and `type-fest` to ^5.10.0
  in the packages that use them.
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
  - @simbo/cli-output@2.0.0
  - @simbo/stringify-error@2.0.0
  - @simbo/user-facing-error@2.0.0

## 1.1.0

### Minor Changes

- 9844824: add `looseGracefulExit()` function

### Patch Changes

- 44fea53: fix package exports for `@simbo/cli-output`
- Updated dependencies [aeaa010]
- Updated dependencies [44fea53]
  - @simbo/stringify-error@1.0.2
  - @simbo/user-facing-error@1.0.2
  - @simbo/cli-output@1.0.1

## 1.0.2

### Patch Changes

- 6639b0f: link related packages in readme
- Updated dependencies [6639b0f]
  - @simbo/stringify-error@1.0.1
  - @simbo/user-facing-error@1.0.1

## 1.0.1

### Patch Changes

- 16222c2: fix typo in readme

## 1.0.0

### Major Changes

- 7142022: Initial Release

### Patch Changes

- Updated dependencies [8a93931]
- Updated dependencies [fcac612]
- Updated dependencies [85224d5]
  - @simbo/user-facing-error@1.0.0
  - @simbo/stringify-error@1.0.0
  - @simbo/cli-output@1.0.0
