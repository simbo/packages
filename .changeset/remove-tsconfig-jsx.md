---
'@simbo/tsconfig': major
---

Remove the `jsx` option from the base configuration.

- `@simbo/tsconfig/base` set `jsx` to `react`, the classic React transform,
  which every configuration inherited and projects with other JSX setups had to
  override.
- `@simbo/tsconfig/vue` sets `jsx` to `preserve` for Vue.

Projects that compile JSX with the classic React transform add `"jsx": "react"`
to their `compilerOptions`. Projects that already set `jsx` themselves need no
change.
