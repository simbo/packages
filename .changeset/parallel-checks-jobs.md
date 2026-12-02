---
'packages-changelog': patch
---

Run the Checks workflow in three parallel jobs without the preflight scripts.

- The job `eslint` runs the ESLint checks, the job `packages` the type and
  archive checks, and the job `tests` the tests and the repository checks; each
  builds what it needs.
- The job `checks` passes only when all three jobs pass and stays the required
  status check; the release and CodeQL dispatches wait for it.
- Each Turbo run starts a task only once; later runs pass `--only` instead of
  cleaning and restoring the builds again.
- Each job restores and saves its own Turbo cache.
- `preflight:repository` runs with the builds of `preflight:checks` (`--only`).
