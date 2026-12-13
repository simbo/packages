---
'@simbo/git-repository': patch
---

Match `paths` literally also when environment variables change how Git reads
pathspecs.

- `listDeletedPaths()` and `listTreeFiles()` pass `--literal-pathspecs` instead
  of the `:(literal)` prefix, which `GIT_LITERAL_PATHSPECS=1` turned into part
  of the path, so that no path matched.
- They remove `GIT_GLOB_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` and
  `GIT_ICASE_PATHSPECS` from the environment of Git, which would otherwise
  conflict with literal matching or make it case-insensitive.
- An empty path still stands for the directory itself, as Git rejects an empty
  pathspec.
