---
'@simbo/tsconfig': minor
---

Raise `target` of `@simbo/tsconfig/browser` and `@simbo/tsconfig/universal` to
`ES2024`.

- The syntax up to ES2024 is Baseline Widely Available, such as the regular
  expression flag `v`.
- `@simbo/tsconfig/vite` and `@simbo/tsconfig/vue` inherit the change.
