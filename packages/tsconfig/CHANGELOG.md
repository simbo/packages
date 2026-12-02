# @simbo/tsconfig

## 5.0.1

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

## 5.0.0

### Major Changes

- 9a01ce6: Limit the APIs of `@simbo/tsconfig/browser` and
  `@simbo/tsconfig/universal` to Baseline Widely Available.

  - `lib` lists the TypeScript sub-libs whose APIs are all Baseline Widely
    Available: `ES2022`, `ES2023.Array`, `ES2023.Intl`, `ES2024.Collection`,
    `ES2024.Object`, `ES2024.Promise`, `ES2024.Regexp` and `ES2024.String`.
  - New APIs include `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers`
    and `String.prototype.isWellFormed`.
  - `ES2023.Collection` (symbols as keys of weak collections) is no longer
    included, as browsers do not widely support it yet.
  - `@simbo/tsconfig/vite` and `@simbo/tsconfig/vue` inherit the changes.

  Code that uses symbols as keys of `WeakMap`, `WeakSet` or `WeakRef` fails to
  type-check. Add `ES2023.Collection` to your own `lib` if your browsers support
  it.

- 9a01ce6: Base `@simbo/tsconfig/vue` on the new configuration
  `@simbo/tsconfig/vite`.

  - It includes the types of `vite/client`, so projects no longer add them.
  - It sets `isolatedModules` in addition to `verbatimModuleSyntax`.

  Projects that extend `@simbo/tsconfig/vue` need `vite` installed. Remove
  `vite/client` from your own `compilerOptions.types` unless the list adds other
  types, such as `vitest/globals`, in which case keep it. Projects that build
  Vue without Vite extend `@simbo/tsconfig/browser` and set the Vue options
  themselves.

- 9a01ce6: Disable `resolveJsonModule` in `@simbo/tsconfig/vue`, like in the
  other browser configurations.

  - Not all browsers of `@simbo/browserslist-config` support standard JSON
    modules yet.
  - The configurations enable `resolveJsonModule` once all their environments
    support JSON modules.

  Projects that import JSON files load them at runtime instead, or set
  `"resolveJsonModule": true` themselves.

### Minor Changes

- 9a01ce6: Add the configuration `@simbo/tsconfig/vite` for browser applications
  built with Vite.

  - It extends `@simbo/tsconfig/browser` with `noEmit` and
    `allowImportingTsExtensions`, as Vite builds the code.
  - It sets `isolatedModules` and `verbatimModuleSyntax`, as Vite transpiles
    every file on its own.
  - It includes the types of `vite/client`.

- 9a01ce6: Raise `target` of `@simbo/tsconfig/browser` and
  `@simbo/tsconfig/universal` to `ES2024`.

  - The syntax up to ES2024 is Baseline Widely Available, such as the regular
    expression flag `v`.
  - `@simbo/tsconfig/vite` and `@simbo/tsconfig/vue` inherit the change.

- 9a01ce6: Raise `target` of `@simbo/tsconfig/node` to `ES2025`.

  - `target` now matches `lib` `ES2025`, which all supported Node.js versions
    support.

- 9a01ce6: Enable `resolveJsonModule` in `@simbo/tsconfig/node`.

  - All supported Node.js versions support standard JSON modules.
  - TypeScript requires the import attribute `with { type: 'json' }` in
    ECMAScript modules.

## 4.0.0

### Major Changes

- ccf5e65: Remove the `jsx` option from the base configuration.

  - `@simbo/tsconfig/base` set `jsx` to `react`, the classic React transform,
    which every configuration inherited and projects with other JSX setups had
    to override.
  - `@simbo/tsconfig/vue` sets `jsx` to `preserve` for Vue.

  Projects that compile JSX with the classic React transform add
  `"jsx": "react"` to their `compilerOptions`. Projects that already set `jsx`
  themselves need no change.

### Minor Changes

- ccf5e65: Add the configuration `@simbo/tsconfig/universal` for code that runs
  in Node.js and in browsers.

  - It provides only the APIs that both share, using the `WebWorker` lib without
    DOM and without `@types/node`.
  - It resolves modules with `NodeNext` and targets `ES2022`.

- ccf5e65: Add the configuration `@simbo/tsconfig/vue` for Vue applications.

  - It extends `@simbo/tsconfig/browser` with `jsx` `preserve`,
    `jsxImportSource` `vue` and `verbatimModuleSyntax`.
  - It sets `noEmit`, `allowImportingTsExtensions` and `resolveJsonModule` for
    projects built by a bundler.
  - It replaces `@vue/tsconfig`; projects add the types of their bundler, such
    as `vite/client`, themselves.

## 3.0.1

### Patch Changes

- ef1d1e5: Document how to build without source maps.

  - The README explains that `sourceMap: false` also needs
    `inlineSources: false`, because the base configuration enables both and
    TypeScript otherwise fails with TS5051.

## 3.0.0

### Major Changes

- 19c8dc1: Require Node.js ^24.15.0 || >=26.0.0 across all packages, as Node.js
  22 reaches its end of life on 2027-04-30.

  - Remove `^22.22.2` from `engines.node` in every package.
  - Update the requirements in the package READMEs.

  Node.js 22 is no longer supported. Upgrade to Node.js ^24.15.0 or >=26.0.0
  before updating these packages.

- 19c8dc1: Target ES2024 and include the ES2025 library in the Node.js
  configuration.

  - `@simbo/tsconfig/node` sets `target` to `ES2024` and `lib` to `["ES2025"]`,
    which all supported Node.js versions run, for example `RegExp.escape()`,
    `Promise.try()` and iterator helpers.
  - The `typescript` peer dependency requires ^6, because TypeScript ships the
    ES2025 library from 6.0 on.
  - `@simbo/tsconfig/browser` does not change.

  Update to TypeScript 6 before updating this package. Projects that extend
  `@simbo/tsconfig/node` get the ES2024 and ES2025 types and syntax, so run
  their type checks after the update.

### Patch Changes

- 19c8dc1: Point the `repository` field of the manifest to the workspace folder.

  - `repository` uses the object form with `type`, `url`, and `directory`, so
    npm links the package folder and resolves relative links in the README from
    there.
  - `packages-changelog` gets the field for the first time.

## 2.1.0

### Minor Changes

- 6f304e0: Include the original sources in source maps (`inlineSources`), so
  debuggers and stack traces show the TypeScript code without publishing `src`.

## 2.0.0

### Major Changes

- 2ded9ff: Require Node.js ^22.22.2 || ^24.15.0 || >=26.0.0 across all packages
  to align with the runtime requirements of the updated dependencies. Node.js
  20, 21, 23 and 25, as well as earlier Node.js 22 and 24 releases, are no
  longer supported. Upgrade to a supported Node.js version before updating these
  packages.
- 2ded9ff: Add TypeScript 6 support while retaining TypeScript 5 compatibility.
  Explicitly include Node.js types in the Node.js configuration for the new
  TypeScript 6 defaults. This stops automatically including other installed
  global type packages, including when using TypeScript 5. Install `@types/node`
  and explicitly list any additional global types alongside `node` in
  `compilerOptions.types` when extending the Node.js configuration.

### Patch Changes

- 2ded9ff: Document the shared Node.js requirements and updated peer
  dependencies. Correct API documentation links, installation and usage
  examples, and repository development instructions. Clarify string count
  conversion, literal replacements and import metadata fallbacks.

## 1.0.4

### Patch Changes

- aeaa010: update readme

## 1.0.3

### Patch Changes

- 275959f: fix package files
- a6fee7f: add package keywords

## 1.0.2

### Patch Changes

- 5a13d4e: add tests
- 1a4493c: improve package file structure

## 1.0.1

### Patch Changes

- 351d7a2: fix typo in package description

## 1.0.0

### Major Changes

- fb86c78: Initial Release
