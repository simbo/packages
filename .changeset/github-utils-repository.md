---
'@simbo/github-utils': minor
---

Add parsing and formatting of the identity of a GitHub repository, with host,
owner and name, as the pure part of `@simbo/github-repository`.

- `parseGitHubRepository()` parses `[HOST/]OWNER/NAME`, with `defaultHost`
  (`DEFAULT_HOST`, `github.com`) for a value without host, and throws a
  `GitHubRepositoryFormatError` with the parsed `value` for another format.
- `parseRemoteUrl()` parses the URL of a Git remote in HTTPS, SSH or SCP-like
  syntax, and returns `undefined` for anything else.
- `formatGitHubRepository()` formats a repository as `HOST/OWNER/NAME` or
  `OWNER/NAME`.
- The types `GitHubRepository`, `ParseGitHubRepositoryOptions` and
  `FormatGitHubRepositoryOptions`.
- Behaves as `parseRepository()`, `parseRemoteUrl()` and `formatRepository()` of
  `@simbo/github-repository`, except for the error class.
