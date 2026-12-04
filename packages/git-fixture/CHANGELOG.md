# @simbo/git-fixture

## 1.0.6

### Patch Changes

- ba88edd: Check whether paths stay inside the repository with `is-path-inside`.

  - New dependency `is-path-inside` (^4.0.0) replaces its own check; behavior
    unchanged.

## 1.0.5

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/git-exec@1.1.1

## 1.0.4

### Patch Changes

- Updated dependencies [dad1eeb]
  - @simbo/git-exec@1.1.0

## 1.0.3

### Patch Changes

- Updated dependencies [b19dfba]
  - @simbo/git-exec@1.0.3

## 1.0.2

### Patch Changes

- c017ffe: Set the license year to 2026, the year the package was first
  published.

  - `LICENSE.md` and the license link in `README.md` name 2026 instead of 2025.

- Updated dependencies [c017ffe]
  - @simbo/git-exec@1.0.2

## 1.0.1

### Patch Changes

- fa8d241: Document how to set and restore the environment for the code under
  test.

  - The README shows `vi.stubEnv()` in `beforeEach()` and `vi.unstubAllEnvs()`
    with `cleanup()` in `afterEach()`.
  - It notes that the variables apply to the whole test process until they are
    restored.

## 1.0.0

### Major Changes

- a68ec52: Add `@simbo/git-fixture` to create temporary Git repositories with a
  neutral configuration for tests.

  - `createGitFixture()` creates a repository in a new temporary directory,
    optionally with an initial commit, and `cloneGitFixture()` clones one.
  - The fixture runs Git, writes files, commits, and removes itself with
    `cleanup()` or `await using`.
  - Global and system configurations are ignored, Git does not search above the
    temporary directory, signing is off, and author, committer, and dates are
    fixed, so commit hashes are reproducible.
  - `env` holds the variables of that configuration for the code under test.
