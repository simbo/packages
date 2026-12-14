---
'@simbo/changesets-utils': patch
---

Report the release plan problems of all changesets from `getChangesetStatus()`
with `since`, as documented.

- A changeset for an unknown package or a mixed changeset that did not change
  since the merge base is now in `problems`. Before, only its parse errors were.
- If the valid changesets fail to plan together, nothing is planned, also with
  `since`, and the error is in `problems`.

A branch with such a changeset from its base now reports a problem that it did
not report before.
