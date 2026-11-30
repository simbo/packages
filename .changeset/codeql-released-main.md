---
'packages-changelog': patch
---

Scan `main` with CodeQL only once per merge, in a workflow of this repository
instead of the default setup.

- The new workflow `codeql.yml` scans pull requests, runs weekly, and is
  dispatched by the Checks workflow for every commit on `main` that has no
  unreleased changesets: release commits and merges that release nothing.
- Pull request scans skip drafts until they are ready for review, skip pull
  requests that change only Markdown files and changesets, and are canceled by a
  new push.
- Dispatched runs are runs of their own and scan the checked commit; manual runs
  are skipped.
- A merge with changesets is scanned through its release commit instead of
  twice.
- It scans the languages `actions` and `javascript-typescript` with the
  categories of the default setup, so existing alerts carry over.
