# @simbo/pnpm-license-check-cli

## 1.0.9

### Patch Changes

- @simbo/find-up-package@4.0.2
  - @simbo/clirk@3.1.2
  - @simbo/monorepo-utils@5.0.2
  - @simbo/pnpm-license-check@1.0.4

## 1.0.8

### Patch Changes

- @simbo/find-up-package@4.0.1
  - @simbo/clirk@3.1.1
  - @simbo/monorepo-utils@5.0.1
  - @simbo/pnpm-license-check@1.0.3

## 1.0.7

### Patch Changes

- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
  - @simbo/monorepo-utils@5.0.0

## 1.0.6

### Patch Changes

- Updated dependencies [8230927]
  - @simbo/monorepo-utils@4.1.0

## 1.0.5

### Patch Changes

- Updated dependencies [df6192a]
- Updated dependencies [df6192a]
  - @simbo/clirk@3.1.0
  - @simbo/find-up-package@4.0.0
  - @simbo/cli-output@3.0.1
  - @simbo/graceful-exit@3.0.2
  - @simbo/monorepo-utils@4.0.8
  - @simbo/pnpm-license-check@1.0.2
  - @simbo/user-facing-error@3.1.0
  - @simbo/zodpak@2.1.0

## 1.0.4

### Patch Changes

- @simbo/find-up-package@3.0.6
  - @simbo/monorepo-utils@4.0.7
  - @simbo/clirk@3.0.7

## 1.0.3

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/cli-output@3.0.1
  - @simbo/clirk@3.0.6
  - @simbo/find-up-package@3.0.5
  - @simbo/graceful-exit@3.0.2
  - @simbo/monorepo-utils@4.0.6
  - @simbo/pnpm-license-check@1.0.2
  - @simbo/user-facing-error@3.1.0
  - @simbo/zodpak@2.1.0

## 1.0.2

### Patch Changes

- 513530c: Run from the nearest package at or above the working directory if
  there is no monorepo, instead of failing in subdirectories.

  - Without a monorepo, the CLI uses the nearest directory with a `package.json`
    at or above the working directory as the root, so it finds the configuration
    file from subdirectories, like in a monorepo.

## 1.0.1

### Patch Changes

- 15fbb7f: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the packages themselves are unchanged.

- Updated dependencies [15fbb7f]
  - @simbo/pnpm-license-check@1.0.1

## 1.0.0

### Major Changes

- 824c091: Add package `@simbo/pnpm-license-check-cli` with the CLI
  `pnpm-license-check` for `@simbo/pnpm-license-check`.

  - Reads the allowed licenses, filters and exceptions with `loadConfig()` of
    the library from `pnpm-license-check.config.yml` or `.yaml` in the
    repository root, or from a YAML file given with `--config`.
  - Replaces the configured filters with those given with `--filter`.
  - Prints all violations and stale exceptions, a hint to install the modules if
    pnpm found no license, or the number of package versions per license.
  - Fails if pnpm lists no package versions, so missing or wrong filters do not
    pass on nothing.
  - Exits with 0 if all licenses are allowed, 1 if there are violations or stale
    exceptions, and 2 on errors.

### Patch Changes

- Updated dependencies [824c091]
  - @simbo/pnpm-license-check@1.0.0
