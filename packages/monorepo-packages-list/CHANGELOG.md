# @simbo/monorepo-packages-list

## 3.0.14

### Patch Changes

- @simbo/monorepo-utils@5.0.2

## 3.0.13

### Patch Changes

- @simbo/monorepo-utils@5.0.1

## 3.0.12

### Patch Changes

- d9fa170: Read the workspaces with `readPackages()` from
  `@simbo/monorepo-utils`.

  - The list holds the same workspaces as before, and outside of a monorepo it
    still rejects with `No monorepo found from <directory>.`
  - The workspace objects passed to the callbacks additionally carry `isRoot`.

- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
  - @simbo/monorepo-utils@5.0.0

## 3.0.11

### Patch Changes

- Updated dependencies [8230927]
  - @simbo/monorepo-utils@4.1.0

## 3.0.10

### Patch Changes

- @simbo/monorepo-utils@4.0.8
  - @simbo/zodpak@2.1.0

## 3.0.9

### Patch Changes

- @simbo/monorepo-utils@4.0.7

## 3.0.8

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/monorepo-utils@4.0.6
  - @simbo/zodpak@2.1.0

## 3.0.7

### Patch Changes

- @simbo/monorepo-utils@4.0.5

## 3.0.6

### Patch Changes

- Updated dependencies [b19dfba]
  - @simbo/monorepo-utils@4.0.4

## 3.0.5

### Patch Changes

- @simbo/monorepo-utils@4.0.3

## 3.0.4

### Patch Changes

- Updated dependencies [209dc05]
- Updated dependencies [209dc05]
  - @simbo/zodpak@2.1.0
  - @simbo/monorepo-utils@4.0.2

## 3.0.3

### Patch Changes

- @simbo/monorepo-utils@4.0.1

## 3.0.2

### Patch Changes

- 17dfaec: Find the workspaces with `@simbo/monorepo-utils` 4.

  - npm workspaces are found only next to a `package-lock.json`, and pnpm
    workspaces only with a root `package.json`.
  - Workspace directories listed in `.gitignore` are now listed, and directories
    that start with a dot are no longer listed.
  - See "Migrating from 3.x" in the README of `@simbo/monorepo-utils`.

- Updated dependencies [17dfaec]
- Updated dependencies [17dfaec]
- Updated dependencies [17dfaec]
  - @simbo/monorepo-utils@4.0.0

## 3.0.1

### Patch Changes

- Updated dependencies [3d93303]
  - @simbo/monorepo-utils@3.0.1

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
  - @simbo/monorepo-utils@3.0.0
  - @simbo/zodpak@2.0.0

## 2.0.3

### Patch Changes

- Updated dependencies [2bf4f7d]
  - @simbo/monorepo-utils@2.0.3

## 2.0.2

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.
- Updated dependencies [6f304e0]
- Updated dependencies [3982c1d]
  - @simbo/monorepo-utils@2.0.2
  - @simbo/zodpak@1.0.1

## 2.0.1

### Patch Changes

- e235985: Update `zod` to ^4.6.7.
- Updated dependencies [e235985]
  - @simbo/monorepo-utils@2.0.1
  - @simbo/zodpak@1.0.0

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
- Updated dependencies [2ded9ff]
- Updated dependencies [2ded9ff]
  - @simbo/monorepo-utils@2.0.0
  - @simbo/zodpak@1.0.0

## 1.1.5

### Patch Changes

- 39c0ab9: fix pnpm workspace dependencies
- Updated dependencies [39c0ab9]
  - @simbo/monorepo-utils@1.0.6
  - @simbo/zodpak@0.1.4

## 1.1.4

### Patch Changes

- faa5cdc: upgrade dependencies and fix linting issues
- Updated dependencies [faa5cdc]
  - @simbo/monorepo-utils@1.0.5
  - @simbo/zodpak@0.1.3

## 1.1.3

### Patch Changes

- Updated dependencies [033b8b5]
  - @simbo/monorepo-utils@1.0.4

## 1.1.2

### Patch Changes

- 6457f71: upgrade dependencies
- Updated dependencies [6457f71]
  - @simbo/monorepo-utils@1.0.3
  - @simbo/zodpak@0.1.2

## 1.1.1

### Patch Changes

- c999daf: upgrade dependencies
- Updated dependencies [c999daf]
  - @simbo/zodpak@0.1.1
  - @simbo/monorepo-utils@1.0.2

## 1.1.0

### Minor Changes

- d3e26a3: improve options validation using zod

### Patch Changes

- db186da: update readme regarding related packages
- Updated dependencies [d10c598]
- Updated dependencies [db186da]
  - @simbo/zodpak@0.1.0
  - @simbo/monorepo-utils@1.0.2

## 1.0.1

### Patch Changes

- @simbo/monorepo-utils@1.0.1

## 1.0.0

### Major Changes

- f564a47: Initial Release

### Patch Changes

- Updated dependencies [2ec260c]
  - @simbo/monorepo-utils@1.0.0
