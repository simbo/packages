# packages-typedocs

## 1.0.1

### Patch Changes

- 9cdde7c: Describe on the start page when the documentation is published.

  - The start page no longer says that the pages are generated after a release
    commit or a manual workflow run; they are published with every release of a
    documented package.

## 1.0.0

### Major Changes

- e1f64b6: Add the site `packages-typedocs` with the TypeDoc pages of the
  packages.

  - The build writes the pages of every package with a TypeScript API to
    `dist/`.
  - The site documents exactly its `workspace:*` dependencies, so that Turbo
    builds them first and Changesets releases the site with them; a test fails
    if a public package with a TypeScript API is not a dependency.
  - The tarball of each release carries the pages in `package/dist/`.
