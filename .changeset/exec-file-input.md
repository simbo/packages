---
'@simbo/exec-file': minor
---

Write standard input to the command with the new option `input`.

- `input` accepts text, which is written as UTF-8, bytes as `Buffer` or
  `Uint8Array`, or a readable stream, such as
  `fileHandle.createReadStream({ autoClose: false })`. Standard input is closed
  after the input; without `input`, it is closed right away as before.
- A stream is detached when the command finishes but never destroyed, so a file
  handle stays open and the rest of an unread stream is left to the caller,
  paused.
- Input that the command does not read, such as `EPIPE` when it exits early, is
  no error; the result of the command counts.
- A stream that has already failed, ended, or been destroyed rejects with an
  `ExecFileError` without running the command.
- If the stream fails, closes before its end, or emits chunks that are no
  strings or bytes, the command is terminated with `SIGTERM`, and with `SIGKILL`
  a second later if it is still running; the call rejects with an
  `ExecFileError` whose `cause` is the error of the input.
- Input of another type throws a `TypeError` before the command runs.
- The new type `ExecFileInput` describes the accepted input.
