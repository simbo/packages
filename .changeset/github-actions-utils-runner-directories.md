---
'@simbo/github-actions-utils': minor
---

Add `isInRunnerDirectory()` to check that a path is inside the workspace or the
temporary directory of the runner.

- Symbolic links are resolved, so a link to a file outside of the directories is
  outside as well; the directories themselves are not inside.
- `findRunnerDirectories()` returns the directories from `GITHUB_WORKSPACE`, or
  the current working directory, and `RUNNER_TEMP`, with symbolic links
  resolved; a directory that does not exist is left out.
- `assertInRunnerDirectory()` rejects a path outside with an error that names
  it.
- A path that cannot be resolved, such as a missing path, rejects with the error
  of `realpath`.
- Adds `is-path-inside` as a dependency.
- The package description and keywords mention the runner directories and list
  inputs.
