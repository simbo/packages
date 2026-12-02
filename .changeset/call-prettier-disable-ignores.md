---
'@simbo/call-prettier': patch
---

Make `disableIgnores` work.

- `--ignore-path` and its empty value are passed as two arguments; Prettier
  ignored the single argument `--ignore-path ''` as an unknown option, so
  `.gitignore` and `.prettierignore` were still respected.
