---
'@simbo/changesets-utils': minor
---

Add `findConsumedChangesets()` to find changesets that were released already.

- It returns the given files that a commit in the history of one of the refs
  deleted, also behind a merge that brought them back, and those that a merge
  dropped.
- In pre mode, it also returns those that `.changeset/pre.json` at one of the
  refs lists.
- It needs the full Git history and throws for unknown refs, with a
  `MissingHistoryError` in a shallow clone.
