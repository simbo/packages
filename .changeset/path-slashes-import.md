---
'path-slashes': major
---

Add package `path-slashes` to the monorepo, continuing its existing npm version
line, with functions to check, add, or remove leading and trailing slashes and
to join path parts with single slashes.

- The API and its behavior for strings are unchanged from version 2.0.1.
- The functions no longer convert other values to strings; JavaScript callers
  must pass strings, as the types already require.
- Requires Node.js `^24.15.0 || >=26.0.0` instead of `>=16`, or a browser that
  is Baseline Widely Available.
- The package defines `exports` instead of `main`; only the package root can be
  imported.
- The source, issues, and changelog moved from `simbo/path-slashes` to
  `simbo/packages`.
