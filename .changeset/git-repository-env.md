---
'@simbo/git-repository': minor
---

Add the option `env` to run the Git commands of a query with other environment
variables.

- All functions accept `env`, merged over `process.env`; a variable set to
  `undefined` is removed.
- `findGitRepositoryRoot()` and `isGitRepositoryRoot()` also take options with
  `cwd` and `env` instead of a directory; a directory still works.
- Callers can remove variables such as `GIT_DIR` and `GIT_INDEX_FILE` that Git
  sets for hooks, so that a query runs on the repository of `cwd`.
