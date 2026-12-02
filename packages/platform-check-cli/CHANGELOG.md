# @simbo/platform-check-cli

## 1.0.1

### Patch Changes

- 6b70f11: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

- Updated dependencies [6b70f11]
  - @simbo/platform-check@1.0.1

## 1.0.0

### Major Changes

- 429be5e: Add package `@simbo/platform-check-cli` with the CLI `platform-check`
  for `@simbo/platform-check`.

  - Reads the options from `platform-check.config.yml`, `.yaml`, `.ts` or `.js`
    in the repository root, or from a file given with `--config`.
  - Prints the supported Node.js release lines, the expected TypeScript settings
    per environment, the data packages and the findings grouped by message, or
    the result as JSON with `--json`.
  - Exits with 0 if everything is current, 1 if there are findings, and 2 on
    errors.

### Patch Changes

- Updated dependencies [429be5e]
  - @simbo/platform-check@1.0.0
