---
'@simbo/github-actions-octokit': minor
---

Add helpers for expected failures of GitHub API requests.

- `ignoreNotFound()` resolves a request that fails with 404 Not Found to
  `undefined` and rejects with every other error.
- `HTTP_STATUS` names the statuses `NOT_FOUND` (404) and `UNPROCESSABLE_ENTITY`
  (422) for `hasStatus()`.
- The type `RepositoryParams` describes the `owner` and `repo` of REST requests.
