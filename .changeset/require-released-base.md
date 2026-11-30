---
'packages-changelog': patch
---

Merge pull requests only on top of a released `main`.

- The new check step "Base Must Be Released" fails while the base of a pull
  request still has unreleased changesets, so that every merge is released on
  its own.
- Pushes to `main` dispatch the release by the same rule, with
  `@simbo/changesets-utils` instead of a `find` over `.changeset/`: changesets
  that `changeset version` would not consume no longer trigger a release, and
  invalid ones still do.
- `scripts/unreleased-changesets.js` checks a commit in a temporary worktree.
- `README.md` and `MAINTAINING.md` describe the check and how to merge a fix
  while `main` is stuck.
