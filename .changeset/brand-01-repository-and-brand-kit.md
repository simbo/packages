---
'@simbo/brand': minor
---

Publish the brand as a versioned, checked brand kit.

- Each release tag adds the brand kit, a ZIP archive of the brand's files, to
  its GitHub release.

- The brand kit holds every ready-made file of the brand that its projects use
  or that is uploaded elsewhere, and the brand guide with its decisions,
  figures, and the exploration of the artwork. It adds the license, the usage
  policy, the changelog, and a README; its release notes come from this
  changelog.

- The brand kit is the npm package `@simbo/brand`.

- The paths of the files in the brand kit are a stable interface: a renamed or
  removed file is a breaking change.

- A checksum and a build provenance attestation prove that the brand kit is
  unchanged and was built from the tagged commit.

- Automation commits, tags, and releases as `simbo[bot]`.

- Every release is checked before it is committed and tagged.
