---
'@simbo/github-actions-utils': minor
---

Add `getEventRange()` to read the range of commits a workflow event introduces.

- Reads `base`, `head`, and, for pushes, `ref` from the payloads of
  `pull_request`, `pull_request_target`, `merge_group`, and `push`.
- `base` is `undefined` for a new branch or tag, whose previous commit is the
  zero SHA.
- Returns `undefined` for other events, for a deleted ref, and for a payload
  without full commit SHAs.
- New `isCommitSha()` and `isZeroSha()` check SHAs as GitHub sends them.
- New types `EventRange` and `RangeEventName`.
