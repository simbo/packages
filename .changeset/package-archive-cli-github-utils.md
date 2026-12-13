---
'@simbo/package-archive-cli': patch
---

Parse and format the repository with `@simbo/github-utils` instead of
`@simbo/github-repository`, which the CLI now uses only to read the repository
from the Git remote.

- `--repo` is parsed with `parseGitHubRepository()`; an invalid value still
  fails with the same message and hint.
- The repository is printed with `formatGitHubRepository()`, unchanged.
