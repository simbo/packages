---
'path-slashes': major
---

Remove all leading or trailing slashes in `withoutLeadingSlash`,
`withoutTrailingSlash`, and `withoutSlashes` instead of only one.

- `withoutLeadingSlash('//foo')` returns `'foo'` instead of `'/foo'`;
  `withoutTrailingSlash` and `withoutSlashes` behave the same way.
- Afterwards, `hasLeadingSlash` and `hasTrailingSlash` always return `false` for
  the result.
