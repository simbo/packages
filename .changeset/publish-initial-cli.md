---
'packages-changelog': patch
---

Publish new packages by hand with `@simbo/package-archive-cli` instead of the
repository script.

- `pnpm run publish-initial '<tag>'` builds the CLI and runs
  `package-archive publish`; `pnpm run publish-initial:check '<tag>'` verifies
  without publishing.
- The GitHub CLI gets the host of the `origin` remote, so `GH_HOST` is no longer
  needed when the default host of the GitHub CLI is another one.
- `scripts/publish-release.js` and its test are removed.
