# Roadmap

> **Status:** Accepted.  
> Updated as the phases progress.

The brand is built in phases. Each phase starts only when the one before it is
accepted, and each ends with its decisions recorded in
[`decisions/`](decisions/README.md).

Version `1.0.0` marks the first binding brand.

## Versioning

The brand follows Semantic Versioning: every breaking change is a new major
version.

- **Major:** a breaking change: a new symbol, brand color, or wordmark, a
  renamed or removed ready-made file of the brand kit, or a stricter rule that
  makes existing uses wrong. The paths of the guide, the decisions, the figures,
  and the exploration in the kit may change in a minor version.

- **Minor:** new elements or graphics.

- **Patch:** corrections and documentation.

## Releases

The product of the brand is the brand kit, the npm package `@simbo/brand`
([0021](decisions/0021-purpose-of-the-repository-and-the-brand-kit.md)). It
holds every ready-made file that the projects of Simbo use or that is uploaded
elsewhere: the avatar, the artwork, the bot avatars, the graphics, and the
design tokens. It adds the brand guide with its decisions and figures, the
license, the usage policy, the changelog, and a README.

The tokens are values only; no stylesheets or code are built here. The website
of the brand is built elsewhere from the package.

Print is not planned. The [print notes](artwork.md#print) list what to check
before a first print.

## Phases

| Phase | Topic                 | Results                                                                                                                                                     | Status |
| ----- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 0     | Setup                 | Repository, tooling, checks, release workflows                                                                                                              | Done   |
| 1     | Brand core            | Positioning, character, tone of voice, do's and don'ts, criteria for design decisions, references                                                           | Done   |
| 2     | Color                 | Brand color and its use, contrast checks, web styling based on Primer                                                                                       | Done   |
| 3     | Voice and conventions | README structure, project naming, badges, emoji use, license notices, commits and changesets, writing guide                                                 | Done   |
| 4     | Artwork               | Exploration, symbol, wordmark, lockup, clear space, minimum sizes, misuse, icons, avatar guide, licensing                                                   | Done   |
| 5     | Typography            | Typefaces beyond the wordmark for brand graphics, documents, and slides; freely licensed only (such as OFL)                                                 | Done   |
| 6     | System                | Avatar versus artwork, the brand architecture of branded, generic, and independent projects, bot avatars                                                    | Done   |
| 7     | Design tokens         | Brand color, artwork colors, and minimum sizes as W3C DTCG tokens, the single source, in the brand kit                                                      | Done   |
| 8     | Graphics              | README files, social previews by position (1280 × 640px), organization avatar, font build                                                                   | Done   |
| 9     | Brand guide           | Complete guide in `docs/`, as GitHub Markdown                                                                                                               | Done   |
| 10    | Release `1.0.0`       | The first binding release, once the criteria below are met                                                                                                  | Open   |
| 11    | Website               | The brand guide as a site at `simbo.de/brand`, for the owner, assistants, and anyone interested, linking the files of the brand kit                         | Open   |
| 12    | Integration           | `simbo.de`, GitHub profile and profile README, the projects by position, consuming tokens and the brand kit, the files of the brand kit hosted by the owner | Open   |

## Before `1.0.0`

To be done for the release:

- Once no further changes are planned, run expert reviews of the different
  aspects, such as brand design, writing, accessibility, licensing, and the
  release setup. Each review sorts its findings into must, should, and could.
  Repeat the reviews until none finds anything of weight. The owner sees every
  result with the proposed changes and decides on each one; nothing is changed
  without that decision.

- Set the effective date of the [usage policy](../BRAND-USAGE.md) and the date
  of every decision record to the day of the release.

- Create the repository `simbo/brand-sources` on GitHub, push its one commit
  with the masters, and archive it.

- Merge the workspace into `simbo/packages`. The release of the monorepo tags
  `@simbo/brand/v1.0.0` and attaches the tarball of the package with its
  checksums to the GitHub release. The owner publishes this first version to npm
  by hand and then sets up trusted publishing for `@simbo/brand`, as
  `NPM_PUBLISHING.md` of the monorepo describes. Check the release, the tarball,
  its checksum, and the package on npm.

## Criteria for `1.0.0`

- Every phase up to the brand guide is done.
- Every file in the brand kit is documented.
- The guides are complete.
- No review leaves a must open.

## After `1.0.0`

To be done once the release is checked:

- Check that the next release reaches npm through trusted publishing.

- Upload the organization avatar, the social previews, and the bot avatars.

- Add the badge of the published version to the README.

- Move what stays true into the guides or the README, such as that releases are
  immutable. Then remove this section, the section before `1.0.0`, and the
  criteria for `1.0.0`; phase 10 stays in the table as done.

## Website

Phase 11 builds the brand guide as the site `sites/brand-guide` in
`simbo/packages`, at `simbo.de/brand`. It reads the package through
`workspace:^`, so content and site change together without a release.

- **Effect:** no new principle; the [brand core](brand-core.md) applies, with
  its neutral voice and the finished form in front.

- **Design:** an editorial theme of its own on the values of Primer (colors,
  font stacks, spacing), not the default theme of the generator
  ([0007](decisions/0007-web-styling-follows-primer.md)). No brand typefaces on
  the web ([0022](decisions/0022-typography-for-brand-graphics.md)). The palette
  of the site is decided in a decision record when the phase starts, as
  [color](color.md) defers it.

- **Content:** the guide, the decisions, and the way to the artwork as a design
  story, with the figures and the exploration embedded, not linked. Links that
  leave the package point to GitHub; the site turns them back into its own pages
  and the files of the kit. A manifest of the pages, their titles, and their
  order in `dist/` saves the site from deriving the structure.

- **Position:** branded, like the brand itself
  ([0024](decisions/0024-brand-architecture.md)), with the icons of the symbol
  and the lockup at the end, and the terms of the [glossary](glossary.md).

- **Readers:** for assistants, the plain Markdown next to the pages, such as an
  `llms.txt`.

- **Versions:** the site is deployed, not versioned; it shows the commit it was
  built from and the version of `@simbo/brand`.

## Beyond the Brand

Work that builds on the brand or serves its projects, but lives elsewhere. Where
each one lives is not decided yet.

- **Hosting of the brand kit:** A release triggers the publishing of the brand
  kit on the owner's server; how is decided there.

- **Styling framework package:** for projects that need some of Primer's styles:
  a CSS framework built on Primer, reduced to what the projects need, as CSS,
  SCSS, or both.

- **Project generators:** READMEs, `LICENSE.md` files, and project configuration
  generated from the conventions, the position, and the license formats of the
  brand, so new projects start aligned.

- **Brand in terminals:** a package for command line tools. It shows the name,
  the links, the license, and the version of a tool in `about`, `--version`, and
  the head of `--help`, with the symbol as an extra. The symbol fits two rows
  only as an image, through the protocols of iTerm2 and Kitty. Text needs at
  least four rows of half blocks; half-circle glyphs cannot show the cut and the
  shift. Detection uses environment variables only, without queries to the
  terminal. It falls back from image to text to a plain line without C44 to
  nothing. It needs a TTY, shows no images under tmux or screen, only the plain
  line in CI, and takes an override in `SIMBO_BRAND`. Its decisions, such as
  where the symbol may appear, are recorded when the work starts.

- **Social preview generator:** a page in the browser, without a backend, that
  reads the repositories of the owner from GitHub with a fine-grained token. It
  shows new and recently changed ones and those without a social preview of
  their own first. It renders their previews by the rules of the
  [graphics](graphics.md#github-social-previews) for download. GitHub has no API
  for uploading them, so that stays a step by hand.
