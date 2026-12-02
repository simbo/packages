---
'packages-changelog': patch
---

Accept the `minimatch` 10 `escape()` advisory until the existing `minimatch`
exception expires.

- Extend the `minimatch` 10 exception in "Security Alerts" with
  GHSA-c859-jr93-m5j4, which affects only `minimatch.escape()`.
- Neither `typedoc` nor `typescript-eslint` calls `escape()`, and minimatch 10
  has no fixed release.
