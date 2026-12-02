---
'@simbo/git-exec': minor
---

Run Git through execa instead of `execFile` from `node:child_process`.

- `git()`, `gitBuffer()` and `gitSucceeds()` run Git with execa `^10.2.1`, still
  without a shell; options, return values and the fields of `GitError` stay the
  same.
- Error messages come from execa: its short message with the reason and the
  command, followed by the standard error output, shortened to 500 characters.
  `GitError.stderr` still holds the full output.
- The command passed to `debug` is quoted by execa: arguments with special
  characters, such as spaces or `=`, are in single quotes.
- `exitCode` stays `undefined` when Git exceeds `maxBuffer`, even if Git already
  exited with code 0, so `gitSucceeds()` still rejects in that case.
- The package now depends on `execa`.

Code that parses the messages of `GitError` must adapt to the new format; use
`exitCode` and `stderr` instead.
