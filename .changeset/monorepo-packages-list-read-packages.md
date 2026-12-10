---
'@simbo/monorepo-packages-list': patch
---

Read the workspaces with `readPackages()` from `@simbo/monorepo-utils`.

- The list holds the same workspaces as before, and outside of a monorepo it
  still rejects with `No monorepo found from <directory>.`
- The workspace objects passed to the callbacks additionally carry `isRoot`.
