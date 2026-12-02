# @simbo/platform-check

## 1.0.1

### Patch Changes

- 6b70f11: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 429be5e: Add package `@simbo/platform-check` to check whether the Node.js and
  ECMAScript platform targets of a repository are still current.

  - Checks `engines.node` of the root and all workspaces, private ones included,
    against the release lines that Node.js maintains, `@types/node` against the
    lowest of them, and `.nvmrc` against the Active LTS line, using the Node.js
    release schedule.
  - Derives the TypeScript sub-libs, `target` and `resolveJsonModule` that the
    lowest supported Node.js version (MDN browser-compat-data) and browsers that
    are Baseline Widely Available on the date of the check (web-features)
    support, with `universal` requiring both.
  - Compares them with shared presets in both directions and with the
    configurations of every workspace, following project references, for
    settings that are ahead of its environment.
  - Accepts release lines that are dropped early and libs that a workspace
    provides beyond its environment, each with a reason, and reports such
    entries once they no longer apply.
  - Reports sub-libs and targets of the installed TypeScript that its mapping
    does not cover, keys of the mapping that the data does not know, and data
    packages, its own and those of Browserslist, that are older than 60 days
    while a newer version exists within or outside the range of their dependent.
  - Tells for each finding whether to raise, lower, add, remove or update a
    setting.
