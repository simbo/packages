---
'packages-changelog': patch
---

Deploy the TypeDoc pages from the releases of `packages-typedocs`.

- After a release of `packages-typedocs`, a separate job of the GitHub Release
  workflow dispatches the Docs workflow, but only for the latest stable version,
  so that a re-run for an older tag never replaces newer pages.
- The Docs workflow accepts only a published stable release, verifies its
  tarball, and deploys `package/dist/` to GitHub Pages. A manual run with a
  version deploys that release, for example to roll back.
- The Release workflow no longer dispatches the Docs workflow.
- The root scripts `docs`, `docs:typedoc`, `clean:docs`, and `serve:docs` and
  the root task `//#docs:typedoc` are removed; TypeDoc and its plugins are
  development dependencies of the site.
