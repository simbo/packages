# Releases

Releases run automatically: when a merge brings changesets to `main`, the
workflows version the affected workspaces, tag them, build and pack each one
once for its GitHub release, and publish that same archive to npm. Every merge
is released on its own. This page explains how the parts fit together; the
runbooks for first publishes, retries, and stuck releases are in
[NPM_PUBLISHING.md](../NPM_PUBLISHING.md) and
[MAINTAINING.md](../MAINTAINING.md#releases-and-npm-publishing).

## From Changeset to npm

1. A pull request adds [changesets](changesets.md) and is squash-merged into
   `main`.
2. The Checks workflow checks the merge. If it passes and `main` has unreleased
   changesets, it dispatches the Release workflow for that commit.
3. The Release workflow applies the changesets, updates the changelogs, the
   versions, and the packages list, and pushes a signed release commit with one
   tag per bumped workspace.
4. For every tag, the GitHub Release workflow builds the workspace, packs it,
   and publishes a GitHub release with the archive and its checksum.
5. For every published release, the Publish workflow downloads the archive,
   verifies it, and publishes it to npm, unless the workspace is private.

[Continuous integration](continuous-integration.md) shows the workflows in
detail.

## Tags and GitHub Releases

Every workspace is tagged as `<name>/v<version>` with its full package name,
such as `@simbo/eslint-config/v3.4.0` or `packages-changelog/v1.8.0`. Every
workspace gets a GitHub release, private ones included; only releases of
`packages-changelog` become the latest release of the repository.

## Build Once, Publish the Release Archive

A package is built and packed once, in the GitHub Release workflow. The release
carries the archive as `pnpm pack` names it, along with `SHA256SUMS`. The
Publish workflow verifies that archive and uploads it unchanged; it never
rebuilds or repacks. What npm receives is exactly what the GitHub release
offers. Decided in
[0013](decisions/0013-build-once-publish-the-release-tarball.md).

A GitHub release can therefore exist before npm makes the version installable,
and an npm failure does not remove the release.
[NPM_PUBLISHING.md](../NPM_PUBLISHING.md) describes first publishes, trusted
publishing, and retries.

## Every Merge Releases on Its Own

A pull request merges only on top of a released `main`. Its check "Base Must Be
Released" fails while the base still has unreleased changesets, that is,
changeset files that `changeset version` would consume, or invalid ones. Branch
protection requires an up-to-date branch, so the branch is updated after the
release commit anyway, and the check then passes. Pushes to `main` dispatch the
release by the same rule (`scripts/unreleased-changesets.js`, built on
`@simbo/changesets-utils`). Decided in
[0012](decisions/0012-every-merge-releases-on-its-own.md).

## Sites

Sites in `sites/` are private workspaces with the layer tag `site`. They are
released like packages but never published to npm. A site lists the workspaces
it is built from as `workspace:*` dependencies, so that Changesets releases a
patch of the site with every release of one of them. Decided in
[0014](decisions/0014-sites-are-released-like-packages.md).

The GitHub Release workflow dispatches the Docs workflow for each release of the
latest stable version of `packages-typedocs`, so that a re-run for an older tag
never replaces newer pages. Docs accepts only a published stable release and
deploys its verified archive (`package/dist/`) to GitHub Pages. To roll back,
run it by hand with an earlier version.

## Versioning

All workspaces follow Semantic Versioning. Beyond the usual API changes, these
are breaking changes and need a major release:

- dropping a supported Node.js release line, see
  [supported environments](supported-environments.md);
- a shared configuration that can make a previously passing run fail, such as a
  new or stricter ESLint rule, see
  [0008](decisions/0008-major-releases-for-stricter-lint-configurations.md);
- moving files that users reference by path, see
  [0010](decisions/0010-css-reset-and-normalize-keeps-its-paths.md).

Raising `lib` or `target` in `@simbo/tsconfig` is a minor change; lowering them
or removing a lib is a breaking change.
