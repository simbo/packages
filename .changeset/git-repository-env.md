---
'@simbo/git-repository': minor
---

Add the option `env` to run the Git commands of a query with other environment
variables.

- All functions that take options accept `env`, merged over `process.env`; a
  variable set to `undefined` is removed.
- Callers can remove variables such as `GIT_DIR` and `GIT_INDEX_FILE` that Git
  sets for hooks, so that a query runs on the repository of `cwd`.
