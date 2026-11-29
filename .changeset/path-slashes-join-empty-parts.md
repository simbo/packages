---
'path-slashes': major
---

Ignore empty parts in `slashJoin` and reduce the slashes between parts to
exactly one.

- Empty strings are ignored: `slashJoin('', 'foo')` returns `'foo'` instead of
  `'/foo'`, and `slashJoin('foo', '', 'bar')` returns `'foo/bar'` instead of
  `'foo//bar'`.
- Parts that consist only of slashes add nothing between other parts:
  `slashJoin('foo', '/', 'bar')` returns `'foo/bar'`.
- Repeated slashes between parts are reduced to one:
  `slashJoin('foo//', '//bar')` returns `'foo/bar'` instead of `'foo///bar'`.
- A leading slash of the first part and a trailing slash of the last part are
  kept as one slash each, also for a single part: `slashJoin('//foo//')` returns
  `'/foo/'` instead of `'//foo//'`.
