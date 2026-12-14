---
'@simbo/exec-file': minor
---

Write standard input to the command with the new option `input`.

- `input` accepts text, which is written as UTF-8, bytes as `Buffer` or
  `Uint8Array`, or a readable stream, such as
  `fileHandle.createReadStream({ autoClose: false })`. Standard input is closed
  after the input; without `input`, it is closed right away as before.
- A stream is detached when the command finishes but never destroyed, so a file
  handle stays open and the rest of an unread stream is left to the caller.
- Input that the command does not read, such as `EPIPE` when it exits early, is
  no error; the result of the command counts.
- If the stream fails, the command is terminated and the call rejects with an
  `ExecFileError` whose `cause` is the stream error.
- The new type `ExecFileInput` describes the accepted input.
