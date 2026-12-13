---
'@simbo/git-repository': minor
---

Add `listDeletedFiles()` and `hashFiles()` to compare files with their deleted
versions.

- `listDeletedFiles()` takes the options of `listDeletedPaths()` and returns
  each deleted path with the blob it had before the deletion, once per blob,
  from `git log --raw`. Deleted submodules are left out.
- `hashFiles()` returns the blobs of files in the order of the paths, or
  `undefined` for a path that is no file or symbolic link. In the working tree,
  it hashes all regular files with one `git hash-object`, with the filters of
  their attributes, and symbolic links as Git stores them. With `ref`, it reads
  the blobs at that commit with `git ls-tree`.
- The new types `DeletedFile` and `HashFilesOptions` describe an entry of
  `listDeletedFiles()` and the options of `hashFiles()`.
