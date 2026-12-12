---
'@simbo/changesets-utils': minor
---

Tell added changesets from modified ones in `getChangesetStatus()`.

- `added` lists the files of `files` that do not exist at the merge base with
  `since`, `changed` those that exist there and were modified.
- Without `since`, `added` lists all of `files` and `changed` is empty.
