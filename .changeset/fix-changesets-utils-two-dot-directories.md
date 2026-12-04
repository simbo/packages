---
'@simbo/changesets-utils': patch
---

List changed files in directories whose names start with two dots under their
package.

- For a package that counts as changed, `getPackagesRequiringChangesets()` now
  includes files such as `packages/a/..config/x.md` in `files`; before, they
  counted as outside of the package.
- Whether a package counts as changed still follows
  `getChangedPackagesSinceRef()` of `@changesets/git`, which ignores such files;
  the README documents this limitation.
- The containment check uses the new dependency `is-path-inside` (^4.0.0).
