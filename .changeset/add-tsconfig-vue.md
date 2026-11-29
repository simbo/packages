---
'@simbo/tsconfig': minor
---

Add the configuration `@simbo/tsconfig/vue` for Vue applications.

- It extends `@simbo/tsconfig/browser` with `jsx` `preserve`, `jsxImportSource`
  `vue` and `verbatimModuleSyntax`.
- It sets `noEmit`, `allowImportingTsExtensions` and `resolveJsonModule` for
  projects built by a bundler.
- It replaces `@vue/tsconfig`; projects add the types of their bundler, such as
  `vite/client`, themselves.
