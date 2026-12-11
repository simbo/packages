---
'@simbo/accessible': minor
---

Add `getPathType()` to get the type of a path with a single `lstat`.

- It returns `'file'`, `'directory'`, `'symlink'`, `'fifo'`, `'socket'`,
  `'block-device'`, `'character-device'`, or `'unknown'`, exported as the type
  `PathType`.
- Like `isSymbolicLink()`, it does not follow the last path component; links in
  parent directories and before a trailing slash are followed.
- A trailing slash after a file is a missing path (`ENOTDIR`), like `test -e`.
- It returns `undefined` only for a missing path (`ENOENT`, `ENOTDIR`) and
  rethrows every other error, such as `EACCES`, unlike the other checks.
- The package description and keywords mention type and link detection.
