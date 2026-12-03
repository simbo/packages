# @simbo/github-actions-utils

## 1.1.3

### Patch Changes

- d6f539d: Parse the repository input of `parseRepository()` with
  `@simbo/github-repository`.

  - The result, the accepted `owner/repo` format and the error messages stay the
    same; values with a host are still rejected.
  - An invalid value keeps the error of `@simbo/github-repository` as `cause`.

## 1.1.2

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- @simbo/stringify-error@3.1.0

## 1.1.1

### Patch Changes

- 3ae5e70: Document in the README that `runAction()` logs error messages
  unredacted, so actions must register their own secrets with
  `core.setSecret()`.

## 1.1.0

### Minor Changes

- 93706c6: Compare `parseOption()` inputs case-insensitively and return the
  option as listed.

  - `parseOption('if-no-changes', ['error', 'warn', 'ignore'], 'error')` returns
    `'warn'` for an input of `Warn` or `WARN`, which threw before.
  - An exact match wins over a match in a different case. A value that matches
    several options only in a different case throws an error that lists them.
  - The error for an unknown value ends in `; case-insensitive)`.

## 1.0.2

### Patch Changes

- Updated dependencies [209dc05]
- Updated dependencies [209dc05]
  - @simbo/stringify-error@3.1.0

## 1.0.1

### Patch Changes

- a7b1f6e: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 23ddaf5: Add `@simbo/github-actions-utils` to run a GitHub Action and parse
  its inputs strictly.

  - `runAction()` runs the main function of an action and fails it through
    `core.setFailed` with the message of the error and its causes; the stack
    trace goes to the debug log.
  - `parseBoolean()` accepts only the boolean values of the YAML 1.2 core schema
    and returns a default for an empty input.
  - `parseOption()` accepts only one of the given options, case-sensitive.
  - `parseRepository()` splits an `owner/repo` input into `{ owner, repo }` and
    falls back to `GITHUB_REPOSITORY`.
  - Errors name the input, the value, and what is expected.
