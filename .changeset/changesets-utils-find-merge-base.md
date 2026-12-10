---
'@simbo/changesets-utils': patch
---

Find the merge base with `findMergeBase()` of `@simbo/git-repository`.

- The detection of a shallow clone without the ref or the merge base moves to
  `@simbo/git-repository`; `MissingHistoryError` and the other errors stay the
  same.
- A `git merge-base` that fails for another reason than missing common history
  now rejects with its `GitError` instead of a message about missing history.
