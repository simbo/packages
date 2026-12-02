---
'@simbo/call-prettier': minor
---

Run Prettier through `@simbo/exec-file` instead of execa.

- Prettier still runs without a shell in the working directory.
- A failing Prettier, for example on unformatted files in `check` mode, rejects
  with an `ExecFileError` instead of an `ExecaError`; the message names the
  command and the exit code, followed by the output of Prettier.
- The package depends on `@simbo/exec-file` instead of `execa`.
