---
'packages-changelog': patch
---

Scan `main` with CodeQL only once per merge, in a workflow of this repository
instead of the default setup.

- The new workflow `codeql.yml` scans pull requests, runs weekly, and is called
  by the Checks workflow for every commit on `main` that has no unreleased
  changesets: release commits and merges that release nothing.
- A merge with changesets is scanned through its release commit instead of
  twice.
- It scans the languages `actions` and `javascript-typescript` with the
  categories of the default setup, so existing alerts carry over.
