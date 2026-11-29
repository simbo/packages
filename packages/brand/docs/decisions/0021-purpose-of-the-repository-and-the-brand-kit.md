# 0021: Purpose of the Repository and the Brand Kit

- **Status:** accepted
- **Date:** 2026-11-22

## Context

The license, the usage policy, and the brand kit were written as if others were
their main users. Reviews kept asking who downloads the brand kit, which files
others may use, and what a binding release promises to whom. The answers decide
what goes into the brand kit and what the policy has to achieve.

## Decision

**Workspace:** The workspace `packages/brand` of `simbo/packages` is the owner's
tool for the brand of Simbo. It is public, so others can read, link, and quote
it. It is not made as a template for the brands of others, though a fork that
uses its code is welcome ([0020](0020-licensing-of-the-brand.md)).

**Brand kit:** The brand kit is the owner's distribution of the brand. It holds
every ready-made file that the projects of Simbo use or that is uploaded
elsewhere, such as avatars, icons, social previews, and the design tokens. It
also carries the brand guide with its decisions, the figures it shows, and the
exploration of the artwork. The website of the brand is built from them and
tells how the artwork was made. It is published as the npm package
`@simbo/brand`. It is made for further processing, such as hosting the files on
the owner's server. How they are processed and hosted is decided outside the
brand.

**Paths:** The paths of the ready-made files, as the README of the brand kit
lists them, and the export `@simbo/brand/tokens` are a stable interface. A
renamed or removed ready-made file is a breaking change
([roadmap](../roadmap.md#versioning)). The guide, the decisions, the figures,
and the exploration come with the kit to be read; their paths may change in a
minor version.

**Usage policy:** The [usage policy](../../BRAND-USAGE.md) applies to the brand
assets wherever a copy of them comes from. The brand kit carries a copy of it,
in the version of its release.

**Other files:** What is not in the brand kit, such as the sources of the
artwork and of the graphics, shows how the brand was made. It is there to be
read, not to be used. The masters of the avatar and the bots, which no build
needs, are kept in the archived repository `simbo/brand-sources`.

**Private:** The brand belongs to Simon Lepel as Simbo and is private. It is not
used commercially; professional work appears under the name Simon Lepel and may
refer to the brand.

## Alternatives

- A brand kit for others, holding only what they may use: leaves out files the
  owner needs and turns the release into a press kit nobody asked for.

- No brand kit, files taken from the workspace: no versions, no checksums, and
  no single place for further processing.

- Building the generated files only for the brand kit, not keeping them in the
  repository: one source less. But the brand guide on GitHub embeds them, and
  the diff of a change would no longer show what it changes.

## Consequences

The brand kit grows with what the owner needs, not with what others ask for.

The release and its checksum serve the further processing: it can check that a
brand kit is unchanged. From the second release on, the provenance on npm also
ties a version to the tagged commit.

The policy states the owner's will and protects the person. It is not a license
for commercial use, and no commercial use needs one
([0020](0020-licensing-of-the-brand.md)).
