# @simbo/github-actions-utils

## 2.1.0

### Minor Changes

- b57eb0c: Accept the runner directories themselves in
  `resolveInRunnerDirectory()` and `assertInRunnerDirectory()` with the new
  option `allowRoots`.

  - `resolveInRunnerDirectory(path, { allowRoots: true })` and
    `assertInRunnerDirectory(path, { allowRoots: true })` accept the workspace
    from `GITHUB_WORKSPACE` and the temporary directory from `RUNNER_TEMP`
    themselves, not only paths inside them, such as a directory input that
    defaults to the workspace.
  - Symbolic links are resolved as before, so a link to the workspace counts as
    the workspace, and the resolved path is returned.
  - `allowRoots` defaults to `false`, so existing calls behave as before.
  - The new type `RunnerDirectoryOptions` describes the options.

## 2.0.0

### Major Changes

- 80d9da4: Move the pure helpers and types for GitHub data to
  `@simbo/github-utils`, so this package keeps only what is bound to the GitHub
  Actions runtime.

  - Removed `isCommitSha()`, `isZeroSha()`, `getEventRange()`,
    `readEventValue()`, `readEventString()` and the types `Repository`,
    `EventRange`, `RangeEventName` and `EventPathSegment`; import them from
    `@simbo/github-utils`, where they behave the same.
  - `parseRepository()` still returns `{ owner, repo }`, now typed as
    `Repository` of `@simbo/github-utils`, which this package depends on.
  - `parseRepository()` validates with `parseGitHubRepository()` of
    `@simbo/github-utils`, with the same errors; for an `owner/repo` value with
    invalid characters, the `GitHubRepositoryFormatError` is the `cause`. The
    dependency `@simbo/github-repository`, and with it its Git packages, is no
    longer installed.
  - `readEventPayload()` and the type `EventPayload` stay in this package.
  - Migration: replace
    `import { getEventRange, readEventPayload } from '@simbo/github-actions-utils';`
    with `import { readEventPayload } from '@simbo/github-actions-utils';` and
    `import { getEventRange } from '@simbo/github-utils';`.

## 1.4.1

### Patch Changes

- @simbo/github-repository@1.0.7

## 1.4.0

### Minor Changes

- e730eb8: Add `parseList()` to read a multi-line input as a list, one value per
  line.

  - Each line is trimmed, and empty lines, also lines of only whitespace, are
    dropped; lines end with `\n`, `\r\n`, or `\r`.
  - Duplicates and the order of the lines are kept; an empty or unset input
    returns an empty array.
  - The package description and keywords mention list inputs.

- e730eb8: Add `resolveInRunnerDirectory()` to resolve a path and check that it
  is inside the workspace or the temporary directory of the runner.

  - Symbolic links are resolved, so a link to a file outside of the directories
    is outside as well; the directories themselves are not inside.
  - It returns the resolved path, to use for all further access, or `undefined`
    for a path outside.
  - `assertInRunnerDirectory()` returns the resolved path as well and rejects a
    path outside with an error that names it.
  - `findRunnerDirectories()` returns the directories from `GITHUB_WORKSPACE`
    and `RUNNER_TEMP`, with symbolic links resolved and each once; a directory
    that does not exist is left out.
  - All three reject if `GITHUB_WORKSPACE` is empty or not set; the path
    functions also reject a relative path and a path that cannot be resolved.
  - Adds `is-path-inside` as a dependency.
  - The package description and keywords mention the runner directories.

## 1.3.3

### Patch Changes

- @simbo/github-repository@1.0.6

## 1.3.2

### Patch Changes

- @simbo/github-repository@1.0.5

## 1.3.1

### Patch Changes

- @simbo/github-repository@1.0.4

## 1.3.0

### Minor Changes

- e15d69f: Add `getEventRange()` to read the range of commits a workflow event
  introduces.

  - Reads `base`, `head`, and, for pushes, `ref` from the payloads of
    `pull_request`, `pull_request_target`, `merge_group`, and `push`.
  - `base` is `undefined` for a new branch or tag, whose previous commit is the
    zero SHA.
  - Returns `undefined` for other events, for a deleted ref, and for a payload
    without full commit SHAs.
  - New `isCommitSha()` and `isZeroSha()` check SHAs as GitHub sends them.
  - New types `EventRange` and `RangeEventName`.

## 1.2.2

### Patch Changes

- @simbo/github-repository@1.0.3

## 1.2.1

### Patch Changes

- @simbo/github-repository@1.0.2

## 1.2.0

### Minor Changes

- 2ef2e98: Add `readEventPayload()`, `readEventValue()`, and `readEventString()`
  to read the event payload of a workflow run without `@actions/github`.

  - `readEventPayload(env = process.env)` parses the file at `GITHUB_EVENT_PATH`
    and returns an empty object if it is empty or not set; a file that cannot be
    read, or does not contain a valid JSON object, throws an error that names
    the path.
  - `readEventValue(payload, ...path)` follows own keys of objects and indexes
    of arrays, and returns `undefined` for paths through `null`, primitives,
    missing keys, or other properties such as `constructor` or `length`.
  - `readEventString(payload, ...path)` returns the value if it is a string, and
    an empty string otherwise.
  - New types `EventPayload` and `EventPathSegment`.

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
