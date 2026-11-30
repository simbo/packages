---
'@simbo/tsconfig': major
---

Limit the APIs of `@simbo/tsconfig/browser` and `@simbo/tsconfig/universal` to
Baseline Widely Available.

- `lib` lists the TypeScript sub-libs whose APIs are all Baseline Widely
  Available: `ES2022`, `ES2023.Array`, `ES2023.Intl`, `ES2024.Collection`,
  `ES2024.Object`, `ES2024.Promise`, `ES2024.Regexp` and `ES2024.String`.
- New APIs include `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers` and
  `String.prototype.isWellFormed`.
- `ES2023.Collection` (symbols as keys of weak collections) is no longer
  included, as browsers do not widely support it yet.
- `@simbo/tsconfig/vite` and `@simbo/tsconfig/vue` inherit the changes.

Code that uses symbols as keys of `WeakMap`, `WeakSet` or `WeakRef` fails to
type-check. Add `ES2023.Collection` to your own `lib` if your browsers support
it.
