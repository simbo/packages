---
'@simbo/tsconfig': minor
---

Add the configuration `@simbo/tsconfig/universal` for code that runs in Node.js
and in browsers.

- It provides only the APIs that both share, using the `WebWorker` lib without
  DOM and without `@types/node`.
- It resolves modules with `NodeNext` and targets `ES2022`.
