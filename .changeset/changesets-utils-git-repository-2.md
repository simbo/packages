---
'@simbo/changesets-utils': minor
---

Update `@simbo/git-repository` to 2.0.0.

The `GitRepositoryError` that the functions reject with, for example for a
directory outside a repository, now comes from `@simbo/git-repository` 2.0.0.
Code that checks it with `instanceof` needs the class of that version, so update
a direct dependency on `@simbo/git-repository` to ^2.0.0 as well.
