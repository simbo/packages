# @simbo/target-config-check-cli

## 1.0.7

### Patch Changes

- @simbo/clirk@3.1.2
  - @simbo/target-config-check@1.0.7

## 1.0.6

### Patch Changes

- @simbo/clirk@3.1.1
  - @simbo/target-config-check@1.0.6

## 1.0.5

### Patch Changes

- Updated dependencies [d9fa170]
  - @simbo/target-config-check@1.0.5

## 1.0.4

### Patch Changes

- Updated dependencies [8230927]
  - @simbo/target-config-check@1.0.4

## 1.0.3

### Patch Changes

- Updated dependencies [df6192a]
  - @simbo/clirk@3.1.0
  - @simbo/cli-output@3.0.1
  - @simbo/graceful-exit@3.0.2
  - @simbo/target-config-check@1.0.3
  - @simbo/user-facing-error@3.1.0
  - @simbo/zodpak@2.1.0

## 1.0.2

### Patch Changes

- @simbo/clirk@3.0.7
  - @simbo/target-config-check@1.0.2

## 1.0.1

### Patch Changes

- 54c259d: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the packages themselves are unchanged.

- Updated dependencies [54c259d]
  - @simbo/target-config-check@1.0.1

## 1.0.0

### Major Changes

- c47cb87: Add package `@simbo/target-config-check-cli` with the CLI
  `target-config-check` for `@simbo/target-config-check`.

  - Checks the monorepo detected from the working directory, or the nearest
    package at or above it.
  - Prints the findings grouped by package and a summary, or the result as JSON
    with `--json`.
  - Exits with 0 if every package matches its target, 1 if there are findings,
    and 2 on errors.

### Patch Changes

- Updated dependencies [c47cb87]
  - @simbo/target-config-check@1.0.0
