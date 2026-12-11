# @simbo/target-config-check

## 1.0.7

### Patch Changes

- @simbo/monorepo-utils@5.0.2

## 1.0.6

### Patch Changes

- @simbo/monorepo-utils@5.0.1

## 1.0.5

### Patch Changes

- d9fa170: Find the checked packages with `findPackagePaths()` from
  `@simbo/monorepo-utils`.

  - The root and, in a monorepo, all workspaces are checked as before, the root
    first.
  - The own merging of the root and the workspace paths is gone.

- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
  - @simbo/monorepo-utils@5.0.0

## 1.0.4

### Patch Changes

- 8230927: Resolve the root of the checked repository with `findPackageRoot()`
  from `@simbo/monorepo-utils`.

  - The root is resolved as before: the monorepo root, else the nearest package
    at or above the working directory.
  - `@simbo/target-config-check` no longer depends on `@simbo/find-up-package`
    directly.

- Updated dependencies [8230927]
  - @simbo/monorepo-utils@4.1.0

## 1.0.3

### Patch Changes

- Updated dependencies [df6192a]
  - @simbo/find-up-package@4.0.0
  - @simbo/monorepo-utils@4.0.8
  - @simbo/zodpak@2.1.0

## 1.0.2

### Patch Changes

- @simbo/find-up-package@3.0.6
  - @simbo/monorepo-utils@4.0.7

## 1.0.1

### Patch Changes

- 54c259d: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the packages themselves are unchanged.

## 1.0.0

### Major Changes

- c47cb87: Add package `@simbo/target-config-check` to check whether every
  package of a repository is configured for the environment it targets.

  - Derives the target of each package from its `package.json`: `engines.node`
    alone is `node`, `browserslist` alone is `browser`, both are `universal`.
  - Checks the root and all workspaces of a monorepo, private ones included, or
    the nearest package at or above the working directory; a private package
    without a target is skipped.
  - Checks that `tsconfig.json` and `tsconfig.build.json` extend the
    `@simbo/tsconfig` preset of the target, following the `extends` chain as
    TypeScript resolves it, so presets based on `browser`, such as `vite` and
    `vue`, are accepted without a list.
  - Checks that the ESLint configuration uses only the target configurations of
    `@simbo/eslint-config` and that the Vitest configuration of `node` and
    `universal` packages sets `environment: 'node'`, reading both as syntax
    trees; a Vite configuration counts for Vitest if there is no Vitest
    configuration.
  - Checks that `browserslist` is declared in `package.json` and extends
    `@simbo/browserslist-config`, and that every public package declares
    `sideEffects`, because bundlers also process packages that run in Node.js.
  - Reads only files of the repository and the installed presets, so the result
    does not change over time; throws `TargetConfigFileError` for files that
    cannot be parsed.
