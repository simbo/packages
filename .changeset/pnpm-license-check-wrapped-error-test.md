---
'packages-changelog': patch
---

Make a test of `@simbo/pnpm-license-check` independent of the pnpm version and
the terminal width.

- The test for a failing pnpm command no longer expects pnpm's error text in one
  line, because pnpm wraps it to the terminal width with frame characters and
  its wording differs between versions.
