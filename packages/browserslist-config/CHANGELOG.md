# @simbo/browserslist-config

## 1.0.3

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

## 1.0.2

### Patch Changes

- 9a01ce6: Document that the `lib` of `@simbo/tsconfig/browser` follows the same
  Baseline.

## 1.0.1

### Patch Changes

- 94c9e9a: Document how to update the Browserslist data and list the resolved
  browsers.

## 1.0.0

### Major Changes

- ccf5e65: Add package `@simbo/browserslist-config` with a shared Browserslist
  configuration.

  - The configuration is the query `baseline widely available with downstream`.
  - Projects extend it with `extends @simbo/browserslist-config` and may widen
    or narrow it with additional queries.
