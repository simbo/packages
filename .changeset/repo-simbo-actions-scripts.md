---
'packages-changelog': patch
---

Replace the release and changeset scripts of the workflows with actions of
[Simbo's Actions](https://github.com/simbo-actions).

- The Release workflow finds the bumped packages with
  `simbo-actions/version-bumps` instead of `scripts/version-bumps.js`.
- The Checks workflow checks all changesets with
  `simbo-actions/changesets-policy` instead of
  `scripts/unreleased-changesets.js` and a shell step: they must be valid, a
  pull request adds one that releases a package, consumed changesets must not
  come back, and only pull requests to `main` need a released base. Violations
  fail pull requests and pushes instead of dispatching a release that fails;
  drafts only get warnings. Dependabot updates of workflows still need no
  changeset.
- The GitHub Release workflow reads the release notes with
  `simbo-actions/changelog-section` instead of `scripts/release-notes.js`;
  release notes no longer start with a timestamp.
- The Publish and Docs workflows download the release archive with
  `simbo-actions/verify-release-assets`, which also checks GitHub's digest of
  every asset.
- `simbo-actions/signed-commit` and `simbo-actions/staged-release` are updated
  to their latest releases.
