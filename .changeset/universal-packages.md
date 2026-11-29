---
'@simbo/git-constants': minor
'@simbo/inject-between-html-comments': minor
'@simbo/plural': minor
'@simbo/stringify-error': minor
'@simbo/user-facing-error': minor
'@simbo/zodpak': minor
---

Support browsers in addition to Node.js.

- The packages declare the shared Browserslist configuration
  `@simbo/browserslist-config` next to `engines`.
- They are built and linted with the `universal` configurations of
  `@simbo/tsconfig` and `@simbo/eslint-config`, which reject Node.js and DOM
  APIs.
