---
'@simbo/github-repository': major
---

Move parsing and formatting of repositories to `@simbo/github-utils`, so this
package keeps only what reads a repository from Git or the environment.

- Removed `parseRepository()`, `parseRemoteUrl()`, `formatRepository()`,
  `DEFAULT_HOST` and the types `GitHubRepository`, `ParseRepositoryOptions` and
  `FormatRepositoryOptions`. Use `parseGitHubRepository()`, `parseRemoteUrl()`,
  `formatGitHubRepository()`, `DEFAULT_HOST` and the types `GitHubRepository`,
  `ParseGitHubRepositoryOptions` and `FormatGitHubRepositoryOptions` of
  `@simbo/github-utils`.
- `parseGitHubRepository()` throws a `GitHubRepositoryFormatError` with the same
  message instead of a `GitHubRepositoryError` with the reason
  `invalid-repository`, which is removed from `GitHubRepositoryErrorReason`.
- `getRemoteRepository()` and `getWorkflowRepository()` behave as before and
  return a `GitHubRepository` of `@simbo/github-utils`, which this package
  depends on.
- Migration: replace
  `import { parseRepository } from '@simbo/github-repository';` with
  `import { parseGitHubRepository } from '@simbo/github-utils';`, and catch
  `GitHubRepositoryFormatError` instead of checking for `invalid-repository`.
