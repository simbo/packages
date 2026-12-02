# @simbo/git-exec

## 1.1.1

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/exec-file@1.0.2

## 1.1.0

### Minor Changes

- dad1eeb: Run Git through `@simbo/exec-file` instead of its own `execFile`
  wrapper.

  - `git()`, `gitBuffer()` and `gitSucceeds()` still run Git without a shell;
    options and return values stay the same, and `debug` receives the same
    command line.
  - `GitError` extends `ExecFileError<string>` from `@simbo/exec-file`. It keeps
    `args`, `exitCode`, `stderr` and `cause`, and adds `file`, `command`,
    `signal`, and the standard output as text in `stdout`; `cause` is now the
    `ExecFileError`.
  - The message puts the standard error output on its own line after
    `<command> failed (<reason>)` instead of after a colon, shortened to 500
    characters; `stderr` still holds the full output.
  - The package now depends on `@simbo/exec-file`.

  Code that parses the messages of `GitError` must adapt to the new format; use
  `exitCode` and `stderr` instead.

### Patch Changes

- Updated dependencies [dad1eeb]
  - @simbo/exec-file@1.0.1

## 1.0.3

### Patch Changes

- b19dfba: Move types into type files so that they can be imported on their own.

  - The package entry points export the same types as before.
  - Modules that need only a type import it from its type file with
    `import type`.

## 1.0.2

### Patch Changes

- c017ffe: Set the license year to 2026, the year the package was first
  published.

  - `LICENSE.md` and the license link in `README.md` name 2026 instead of 2025.

## 1.0.1

### Patch Changes

- 0bbde2e: Document when `GitError.exitCode` is `undefined`.

  - The README explains that `exitCode` is `undefined` when Git could not be
    started, was terminated by a signal, or exceeded `maxBuffer`.
  - An example shows how to tell a failed command from a Git that could not run.

## 1.0.0

### Major Changes

- dab18e8: Add `@simbo/git-exec` to run Git commands asynchronously without a
  shell.

  - `git()` returns the trimmed standard output, `gitBuffer()` the raw output
    for binary data, and `gitSucceeds()` whether the command exited with code 0.
  - The options are `cwd`, `env` (merged over `process.env`), `maxBuffer` (1 GiB
    by default), and a `debug` callback, such as `core.debug` in GitHub Actions.
  - Failures reject with a `GitError` that holds the arguments, the exit code,
    and the standard error output.
