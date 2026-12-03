---
'@simbo/find-git-repository-root': patch
---

Deprecate the package in favor of `findGitRepositoryRoot()` of
`@simbo/git-repository`, which behaves the same and adds further repository
queries.

- Add a deprecation notice and a migration example to the `README.md`.
- Mark `findGitRepositoryRoot()` as `@deprecated`.
- Point the `homepage` to the tag of this release, because the package will be
  removed from the repository.

This is the final release. The package receives no further updates.
