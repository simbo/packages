---
'@simbo/github-actions-utils': minor
---

Add `resolveInRunnerDirectory()` to resolve a path and check that it is inside
the workspace or the temporary directory of the runner.

- Symbolic links are resolved, so a link to a file outside of the directories is
  outside as well; the directories themselves are not inside.
- It returns the resolved path, to use for all further access, or `undefined`
  for a path outside.
- `assertInRunnerDirectory()` returns the resolved path as well and rejects a
  path outside with an error that names it.
- `findRunnerDirectories()` returns the directories from `GITHUB_WORKSPACE` and
  `RUNNER_TEMP`, with symbolic links resolved and each once; a directory that
  does not exist is left out.
- All three reject if `GITHUB_WORKSPACE` is empty or not set; the path functions
  also reject a relative path and a path that cannot be resolved.
- Adds `is-path-inside` as a dependency.
- The package description and keywords mention the runner directories.
