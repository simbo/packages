---
'@simbo/brand': minor
---

Publish the brand as a versioned, checked brand kit.

- Each release adds the npm package of the brand kit, as a tarball with its
  SHA-256 checksum, to the GitHub release of its tag.

- The brand kit holds every ready-made file of the brand that its projects use
  or that is uploaded elsewhere. It also holds the brand guide with its
  decisions, figures, and the exploration of the artwork. It adds the license,
  the usage policy, the changelog, and a README; its release notes come from
  this changelog.

- The brand kit is the npm package `@simbo/brand`. Its files are at the root of
  the package, and its README is the page of the package on npm.

- Relative links that leave the brand kit, and the links of the design tokens,
  point to the tag of its release.

- The names and paths of the ready-made files that the README of the brand kit
  lists, and the export `@simbo/brand/tokens`, are a stable interface: renaming
  or removing one is a breaking change. The paths of the guide, the decisions,
  the figures, and the exploration may change in a minor version.

- From the second release on, the package reaches npm through trusted
  publishing, with a provenance that ties it to the tagged commit.

- Automation commits, tags, and releases as `simbo[bot]`.

- Every release is checked before it is committed and tagged.
