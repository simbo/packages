---
'@simbo/tsconfig': minor
---

Add the configuration `@simbo/tsconfig/vite` for browser applications built with
Vite.

- It extends `@simbo/tsconfig/browser` with `noEmit` and
  `allowImportingTsExtensions`, as Vite builds the code.
- It sets `isolatedModules` and `verbatimModuleSyntax`, as Vite transpiles every
  file on its own.
- It includes the types of `vite/client`.
