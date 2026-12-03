---
'packages-changelog': patch
---

Remove the deprecated package `@simbo/git-constants` from the monorepo.

- Its final release 3.1.1 points to `@simbo/git-refs` for the ref prefixes.
- Remove it from the documented packages of `packages-typedocs`.
- Keep the tags `@simbo/git-constants/v*` and their GitHub releases.
