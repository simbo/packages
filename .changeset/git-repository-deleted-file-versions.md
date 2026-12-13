---
'@simbo/git-repository': minor
---

Add `listDeletedFiles()` and `hashWorkingTreeFile()` to compare files with their
deleted versions.

- `listDeletedFiles()` takes the options of `listDeletedPaths()` and returns
  each deleted path with the blob it had before the deletion, once per blob,
  from `git log --raw`. Deleted submodules are left out.
- `hashWorkingTreeFile()` returns the blob that Git would store for a file of
  the working tree, with `git hash-object` and the filters of its attributes, or
  `undefined` if the path is no regular file.
- The new type `DeletedFile` describes an entry of `listDeletedFiles()`.
