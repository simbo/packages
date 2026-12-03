---
'packages-changelog': patch
---

Run commands in the tests of `@simbo/pnpm-license-check` with
`@simbo/exec-file`.

- The temporary pnpm project helper installs with `execFile()` from
  `@simbo/exec-file` instead of `promisify(execFile)` from `node:child_process`.
