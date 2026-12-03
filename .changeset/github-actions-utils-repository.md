---
'@simbo/github-actions-utils': patch
---

Parse the repository input of `parseRepository()` with
`@simbo/github-repository`.

- The result, the accepted `owner/repo` format and the error messages stay the
  same; values with a host are still rejected.
- An invalid value keeps the error of `@simbo/github-repository` as `cause`.
