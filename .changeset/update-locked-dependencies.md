---
'packages-changelog': patch
---

Update the locked dependencies to the newest versions within their ranges.

- `cross-spawn` to 7.1.2, which fixes command injection on Windows (advisories
  [1](https://github.com/advisories/GHSA-w3gc-668g-rf8f) and
  [2](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)).
- Other transitive dependencies to their latest patch and minor versions, such
  as `@octokit/request`, `brace-expansion`, `postcss` and `tinyexec`.
