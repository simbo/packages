# @simbo/exec-file

## 1.0.2

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

## 1.0.1

### Patch Changes

- dad1eeb: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 3ae5e70: Add package `@simbo/exec-file` to run executables without a shell and
  get their output as text or buffer.

  - `execFile()` returns the standard output and standard error as text,
    `execFileBuffer()` as buffers for binary data.
  - Standard input is closed, so a command that reads it does not wait forever.
  - Failures reject with an `ExecFileError<string>` or `ExecFileError<Buffer>`
    that holds the executable, the arguments, the command line, the exit code,
    the signal, and the output; the message names the command and the reason,
    followed by the output shortened to 500 characters.
  - `exitCode` is set only when the command exited on its own, not on a timeout,
    so callers can tell a reported failure from a command that could not run to
    completion.
  - Options for the working directory, environment variables merged over
    `process.env`, `maxBuffer` (default 256 MiB, limited to the maximum string
    length of V8 for text), a timeout, an `AbortSignal`, and a `debug` callback.
  - `formatCommand()` formats a command line for messages.
  - No dependencies; Windows batch files are not supported.
