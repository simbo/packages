---
'@simbo/eslint-config': major
---

Update `eslint-plugin-unicorn` to ^80.0.0, which enables new rules in the
`unicorn` configurations.

- Enable `unicorn/prefer-options-parameter`, `unicorn/prefer-regexp-exec` and
  `unicorn/require-spread-parentheses` through the `recommended` preset.
- Turn off `unicorn/no-async-promise-finally`, which the preset no longer
  enables.
- Several rules report more cases, such as `unicorn/no-useless-coercion` for a
  redundant `!!` and `unicorn/prefer-json-import` for `createRequire()`.

The new and extended rules can report errors in code that passed before. Fix the
findings or turn the rules off in your own configuration.
