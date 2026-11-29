# @simbo/zodpak

## 2.1.0

### Minor Changes

- 209dc05: Support browsers in addition to Node.js.

  - The packages declare the shared Browserslist configuration
    `@simbo/browserslist-config` next to `engines`.
  - They are built and linted with the `universal` configurations of
    `@simbo/tsconfig` and `@simbo/eslint-config`, which reject Node.js and DOM
    APIs.

### Patch Changes

- 209dc05: Declare the packages free of side effects with
  `"sideEffects": false`, so bundlers can drop unused modules.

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

## 1.0.1

### Patch Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.

## 1.0.0

### Major Changes

- 2ded9ff: Require Node.js ^22.22.2 || ^24.15.0 || >=26.0.0 across all packages
  to align with the runtime requirements of the updated dependencies. Node.js
  20, 21, 23 and 25, as well as earlier Node.js 22 and 24 releases, are no
  longer supported. Upgrade to a supported Node.js version before updating these
  packages.
- 2ded9ff: Require `zod-validation-error` ^5 instead of ^4 and accept Zod ^4 as
  a peer dependency. Consumers must upgrade `zod-validation-error` to version 5.

### Patch Changes

- 2ded9ff: Update documentation links from `simbo.codes` to `simbo.de`,
  including the package READMEs and generated package list.
- 2ded9ff: Document the shared Node.js requirements and updated peer
  dependencies. Correct API documentation links, installation and usage
  examples, and repository development instructions. Clarify string count
  conversion, literal replacements and import metadata fallbacks.

## 0.1.4

### Patch Changes

- 39c0ab9: fix pnpm workspace dependencies

## 0.1.3

### Patch Changes

- faa5cdc: upgrade dependencies

## 0.1.2

### Patch Changes

- 6457f71: upgrade dependencies

## 0.1.1

### Patch Changes

- c999daf: upgrade dependencies

## 0.1.0

### Minor Changes

- d10c598: Initial Release
