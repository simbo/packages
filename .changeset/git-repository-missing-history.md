---
'@simbo/git-repository': major
---

Reject a ref missing from a shallow clone with the new reason `missing-history`
instead of `unknown-ref`.

- `resolveCommit()` checks whether the clone is shallow when it cannot resolve a
  ref. In a shallow clone it rejects with `missing-history`, in a clone with its
  complete history still with `unknown-ref`.
- The message names the shallow clone as a possible cause, because Git cannot
  tell a ref outside the fetched history apart from a ref that does not exist.

Migration: code that checks `reason === 'unknown-ref'` also needs to handle
`missing-history` for shallow clones, for example in CI checkouts with a fetch
depth. `GitRepositoryErrorReason` has new members, so exhaustive checks over it
need the new cases.
