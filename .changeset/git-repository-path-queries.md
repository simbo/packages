---
'@simbo/git-repository': minor
---

Add `listDeletedPaths()` and `listTreeFiles()` to query paths in the history and
at a commit.

- `listDeletedPaths()` lists the paths that a commit of a selection deleted,
  each once and sorted. It takes the same commit selection as `countCommits()`
  and follows all parents of merges, so a merge that drops a path counts and a
  merge that brings a path back does not hide its deletion.
- `listTreeFiles()` lists the files at a commit, including symbolic links,
  without submodules.
- Both take `paths`, relative to `cwd` and matched literally, and return paths
  relative to `cwd`.
- A path deleted and added again still counts as deleted, and a shallow clone
  misses older deletions without an error.
- The package description and keywords mention both queries.
