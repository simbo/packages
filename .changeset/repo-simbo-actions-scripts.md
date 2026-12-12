---
'packages-changelog': patch
---

Replace the release and changeset scripts of the workflows with actions of
[Simbo's Actions](https://github.com/simbo-actions).

- The Release workflow finds the bumped packages with
  `simbo-actions/version-bumps` instead of `scripts/version-bumps.js`.
- The Checks workflow reads unreleased changesets of `main` and of the base of a
  pull request with `simbo-actions/changesets-status` instead of
  `scripts/unreleased-changesets.js`.
- Pull requests must add a valid changeset that releases a package, checked by
  `simbo-actions/changesets-required`; Dependabot updates of workflows still
  need none.
- Only pull requests to `main` need a released base; pull requests to other
  branches may have unreleased changesets in their base.
- Invalid changesets fail the checks of pull requests and pushes to `main`
  instead of dispatching a release that fails.
- The GitHub Release workflow reads the release notes with
  `simbo-actions/changelog-section` instead of `scripts/release-notes.js`;
  release notes no longer start with a timestamp.
- `simbo-actions/signed-commit` and `simbo-actions/staged-release` are updated
  to their latest releases.
