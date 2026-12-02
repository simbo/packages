---
'@simbo/git-exec': minor
---

Run Git through `@simbo/exec-file` instead of its own `execFile` wrapper.

- `git()`, `gitBuffer()` and `gitSucceeds()` still run Git without a shell;
  options and return values stay the same, and `debug` receives the same command
  line.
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
