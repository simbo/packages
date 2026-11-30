---
'packages-changelog': patch
---

Add the workspace folder `sites/` for private sites.

- `pnpm-workspace.yaml` and `workspaces` list `sites/*`.
- The Turbo boundaries tag `site` may depend on every workspace; no workspace
  may depend on it.
- The Checks workflow checks only the affected workspaces when a pull request
  changes nothing but workspaces in `sites/`, `packages/`, `changelog/`, and
  changesets.
- Drafts skip the build and checks of the sites, which replaces the root script
  `preflight:repository:no-docs`.
- The packages list links API documentation only for the packages that
  `packages-typedocs` depends on, which are the ones it documents.
