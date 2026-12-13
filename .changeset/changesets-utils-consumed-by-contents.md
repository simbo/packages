---
'@simbo/changesets-utils': minor
---

Match consumed changesets in `findConsumedChangesets()` by their contents, not
only by their paths.

- A file counts as consumed only if a commit in the history of one of the refs
  deleted a version of it with the same contents as the file in the working
  tree. It uses `listDeletedFiles()` and `hashFiles()` of
  `@simbo/git-repository`.
- A new changeset that reuses the name of a released one with other contents no
  longer counts as consumed. A released changeset that was added again with the
  same contents still does. A changeset whose text changed after its release
  does not count, and a missing file only counts through pre mode.
- The new option `ref` compares the files at a commit instead of the working
  tree, for files from `getChangesetStatus({ ref })`.
- The new option `match: 'path'` keeps the old matching by path alone, which
  also catches a changed text but counts every reuse of a name; `contents` is
  the default. The new type `ConsumedChangesetMatch` describes the option.
- Changesets that `.changeset/pre.json` at a ref lists still count as before.
