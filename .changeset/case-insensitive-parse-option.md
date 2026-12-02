---
'@simbo/github-actions-utils': minor
---

Compare `parseOption()` inputs case-insensitively and return the option as
listed.

- `parseOption('if-no-changes', ['error', 'warn', 'ignore'], 'error')` returns
  `'warn'` for an input of `Warn` or `WARN`, which threw before.
- An exact match wins over a match in a different case. A value that matches
  several options only in a different case throws an error that lists them.
- The error for an unknown value ends in `; case-insensitive)`.
