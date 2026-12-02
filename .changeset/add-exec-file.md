---
'@simbo/exec-file': major
---

Add package `@simbo/exec-file` to run executables without a shell and get their
output as text or buffer.

- `execFile()` returns the standard output and standard error as text,
  `execFileBuffer()` as buffers for binary data.
- Failures reject with an `ExecFileError` that holds the executable, the
  arguments, the command line, the exit code, the signal, and the output; the
  message names the command and the reason, followed by the output shortened to
  500 characters.
- `exitCode` is set only when the command exited on its own, so callers can tell
  a reported failure from a command that could not run to completion.
- Options for the working directory, environment variables merged over
  `process.env`, `maxBuffer` (default 256 MiB), a timeout, an `AbortSignal`, and
  a `debug` callback.
- `formatCommand()` formats a command line for messages.
- No dependencies; Windows batch files are not supported.
