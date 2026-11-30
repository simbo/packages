---
'packages-changelog': patch
---

Install only what the release jobs run.

- The GitHub Release workflow installs the root, the tagged workspace with its
  workspace dependencies, and `@simbo/monorepo-utils`.
- The Release workflow installs the root and its tools, and updates the lockfile
  with `pnpm install --lockfile-only`.
