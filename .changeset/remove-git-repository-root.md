---
'packages-changelog': patch
---

Remove the deprecated packages `@simbo/find-git-repository-root` and
`@simbo/is-git-repository-root` from the monorepo.

- Their final releases 4.0.5 point to `@simbo/git-repository`, which provides
  both functions unchanged.
- Remove them from the documented packages of `packages-typedocs`.
- Keep their tags `@simbo/<name>/v*` and their GitHub releases.
