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

- `@simbo/tsconfig/vue` Configuration for Vue applications, based on the browser
  configuration (see [tsconfig.vue.json](./configs/tsconfig.vue.json))

The Node.js configuration explicitly includes `@types/node`. Install it
alongside TypeScript when using `@simbo/tsconfig/node`. If your project needs
additional global types, list them together with `node` in
`compilerOptions.types`.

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

## Vue Configuration

The Vue configuration extends the browser configuration with the options that
Vue single-file components and a bundler need: `jsx` `preserve` with
`jsxImportSource` `vue`, `verbatimModuleSyntax` for `<script setup>`, and
`noEmit` with `allowImportingTsExtensions` and `resolveJsonModule`. It replaces
`@vue/tsconfig`; do not extend both.

Type-check with `vue-tsc`. Add the types of your bundler yourself, for example
for Vite:

```json
{
  "extends": "@simbo/tsconfig/vue",
  "include": ["src/**/*.ts", "src/**/*.vue"],
  "compilerOptions": {
    "types": ["vite/client"]
  }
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
