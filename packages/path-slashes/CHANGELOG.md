# path-slashes

## 3.0.0

### Major Changes

- 5cb70cc: Add package `path-slashes` to the monorepo, continuing its existing
  npm version line, with functions to check, add, or remove leading and trailing
  slashes and to join path parts with single slashes.

  - Requires Node.js `^24.15.0 || >=26.0.0` instead of `>=16`, or a browser that
    is Baseline Widely Available.
  - The package defines `exports` instead of `main`; only the package root can
    be imported.
  - The functions no longer convert other values to strings; JavaScript callers
    must pass strings, as the types already require.
  - The source, issues, and changelog moved from `simbo/path-slashes` to
    `simbo/packages`.

- 5cb70cc: Ignore empty parts in `slashJoin` and reduce the slashes between
  parts to exactly one.

  - Empty strings are ignored: `slashJoin('', 'foo')` returns `'foo'` instead of
    `'/foo'`, and `slashJoin('foo', '', 'bar')` returns `'foo/bar'` instead of
    `'foo//bar'`.
  - Parts that consist only of slashes add nothing between other parts:
    `slashJoin('foo', '/', 'bar')` returns `'foo/bar'`.
  - Repeated slashes between parts are reduced to one:
    `slashJoin('foo//', '//bar')` returns `'foo/bar'` instead of `'foo///bar'`.
  - A leading slash of the first part and a trailing slash of the last part are
    kept as one slash each, also for a single part: `slashJoin('//foo//')`
    returns `'/foo/'` instead of `'//foo//'`.

- 5cb70cc: Remove all leading or trailing slashes in `withoutLeadingSlash`,
  `withoutTrailingSlash`, and `withoutSlashes` instead of only one.

  - `withoutLeadingSlash('//foo')` returns `'foo'` instead of `'/foo'`;
    `withoutTrailingSlash` and `withoutSlashes` behave the same way.
  - Afterwards, `hasLeadingSlash` and `hasTrailingSlash` always return `false`
    for the result.

### Minor Changes

- 5cb70cc: Add `collapseSlashes` to reduce every sequence of slashes in a path
  or URL to a single slash.

  - The slashes after a URL scheme, such as `https://` or `file:///`, are kept.

- 5cb70cc: Accept readonly arrays in `slashJoin`, such as arrays declared
  `as const`.
