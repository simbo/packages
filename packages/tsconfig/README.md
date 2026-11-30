# Simbo's TypeScript Configurations

📦 [**`@simbo/tsconfig`**](https://npmjs.com/package/@simbo/tsconfig)

Shared TypeScript configurations for TypeScript 6.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/tsconfig` from the npm registry:

```bash
npm i -D typescript @types/node @simbo/tsconfig
```

## Extendable Configurations

- `@simbo/tsconfig/base` Base configuration (see
  [tsconfig.base.json](./configs/tsconfig.base.json))

- `@simbo/tsconfig/node` Node.js specific configuration (see
  [tsconfig.node.json](./configs/tsconfig.node.json))

- `@simbo/tsconfig/browser` Browser specific configuration (see
  [tsconfig.browser.json](./configs/tsconfig.browser.json))

- `@simbo/tsconfig/universal` Configuration for code that runs in Node.js and in
  browsers (see [tsconfig.universal.json](./configs/tsconfig.universal.json))

- `@simbo/tsconfig/vite` Configuration for browser applications built with Vite,
  based on the browser configuration (see
  [tsconfig.vite.json](./configs/tsconfig.vite.json))

- `@simbo/tsconfig/vue` Configuration for Vue applications built with Vite,
  based on the Vite configuration (see
  [tsconfig.vue.json](./configs/tsconfig.vue.json))

The Node.js configuration explicitly includes `@types/node`. Install it
alongside TypeScript when using `@simbo/tsconfig/node`. If your project needs
additional global types, list them together with `node` in
`compilerOptions.types`.

## ECMAScript Versions

The configurations provide the ECMAScript APIs that all supported environments
have, because bundlers transpile syntax but add no polyfills:

- `node` provides ES2025, the APIs of the lowest supported Node.js version, and
  enables `resolveJsonModule`. Import JSON modules with `with { type: 'json' }`.
- `browser`, `vite`, `vue` and `universal` provide the APIs that are
  [Baseline Widely Available](https://web.dev/baseline), like
  `@simbo/browserslist-config`. `lib` lists TypeScript sub-libs, as some APIs of
  ES2023 and ES2024 are not widely available yet, such as resizable array
  buffers or `Atomics.waitAsync`. JSON modules are not widely available either.

To use newer APIs, add their libs together with a polyfill:

```json
{
  "extends": "@simbo/tsconfig/browser",
  "compilerOptions": {
    "lib": ["ES2025", "DOM"]
  }
}
```

## Universal Configuration

The universal configuration is for packages that run in Node.js and in browsers
alike. It provides only the APIs that both share, so the compiler rejects
Node.js APIs such as `process` or `Buffer` as well as DOM APIs such as
`document` or `window`.

TypeScript has no lib for this shared set of APIs. The configuration uses the
`WebWorker` lib, which comes closest: it contains web platform APIs such as
`URL`, `fetch`, `TextEncoder`, `AbortController`, timers and streams, but no DOM
and no Node.js APIs. The configuration does not target web workers.

A few globals exist only in web workers, such as `self`, `postMessage` and
`importScripts`. The universal configuration of `@simbo/eslint-config` reports
them. It does not need `@types/node`; `compilerOptions.types` is empty.

## Vite Configuration

The Vite configuration extends the browser configuration for applications that
Vite builds. TypeScript only checks the code: `noEmit` with
`allowImportingTsExtensions`. Vite transpiles every file on its own, so the
configuration sets `isolatedModules` and `verbatimModuleSyntax`; import types
with `import type`. It includes the types of `vite/client` for
`import.meta.env`, `import.meta.hot` and asset imports, so install `vite` in the
project.

Vite builds for Baseline Widely Available browsers by default, which matches
`@simbo/browserslist-config`; there is no need to set `build.target`.

`compilerOptions.types` replaces the list of the configuration instead of
extending it. A configuration that adds types, such as one for tests, lists
`vite/client` again:

```json
{
  "extends": "@simbo/tsconfig/vite",
  "include": ["src/**/*.test.ts"],
  "compilerOptions": {
    "types": ["vite/client", "vitest/globals", "node"]
  }
}
```

## Vue Configuration

The Vue configuration extends the Vite configuration with `jsx` `preserve` and
`jsxImportSource` `vue` for single-file components. It replaces `@vue/tsconfig`;
do not extend both. Type-check with `vue-tsc`:

```json
{
  "extends": "@simbo/tsconfig/vue",
  "include": ["src/**/*.ts", "src/**/*.vue"]
}
```

## Example

In your `tsconfig.json`:

```json
{
  "extends": "@simbo/tsconfig/node",
  "compilerOptions": {
    // add custom settings here
  }
}
```

## Source Maps

The base configuration enables `sourceMap` together with `inlineSources`, so the
source maps contain the original sources. To build without source maps, disable
both options; with `sourceMap` alone, TypeScript fails with TS5051:

```json
{
  "extends": "@simbo/tsconfig/node",
  "compilerOptions": {
    "sourceMap": false,
    "inlineSources": false
  }
}
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
