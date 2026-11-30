---
'@simbo/tsconfig': major
---

Base `@simbo/tsconfig/vue` on the new configuration `@simbo/tsconfig/vite`.

- It includes the types of `vite/client`, so projects no longer add them.
- It sets `isolatedModules` in addition to `verbatimModuleSyntax`.

Projects that extend `@simbo/tsconfig/vue` need `vite` installed. Remove
`vite/client` from your own `compilerOptions.types` unless the list adds other
types, such as `vitest/globals`, in which case keep it. Projects that build Vue
without Vite extend `@simbo/tsconfig/browser` and set the Vue options
themselves.
