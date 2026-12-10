---
'@simbo/changesets-utils': patch
---

Find the merge base with `findMergeBase()` of `@simbo/git-repository`.

- The detection of a shallow clone without the ref or the merge base moves to
  `@simbo/git-repository`; `MissingHistoryError` stays the same.
- An unknown ref rejects with the message of `@simbo/git-repository`, such as
  `Cannot resolve the Git ref "main" to a commit.`, which also names `HEAD` if
  `HEAD` is the unknown ref.
- A `git merge-base` that fails for another reason than missing common history
  rejects with its `GitError` instead of a message about missing history.
