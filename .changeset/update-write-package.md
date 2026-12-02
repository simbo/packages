---
'@simbo/package-json': patch
---

Update `write-package` to ^8.0.0.

- Users now get `deepmerge-ts` 8 instead of version 7, which is affected by a
  [security advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx).
- `write-package` 8 requires Node.js 22, below the Node.js versions this package
  supports.
