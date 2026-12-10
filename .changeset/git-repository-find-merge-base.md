---
'@simbo/git-repository': minor
---

Add `findMergeBase()` to find the merge base of a ref and `HEAD`.

- Both refs are resolved with `resolveCommit()`, so a ref that starts with a
  dash is never read as an option; the option `head` replaces `HEAD`.
- Refs without history in common reject with the new reason `no-merge-base`, or
  with `missing-history` in a shallow clone.
