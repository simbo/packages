---
'@simbo/tsconfig': major
---

Disable `resolveJsonModule` in `@simbo/tsconfig/vue`, like in the other browser
configurations.

- Not all browsers of `@simbo/browserslist-config` support standard JSON modules
  yet.
- The configurations enable `resolveJsonModule` once all their environments
  support JSON modules.

Projects that import JSON files load them at runtime instead, or set
`"resolveJsonModule": true` themselves.
