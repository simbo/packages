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
  renamed or removed file of the brand kit, or a stricter rule that makes
  existing uses wrong.

- **Minor:** new elements or graphics.

- **Patch:** corrections and documentation.

## Releases

The product of this repository is the brand kit, the npm package `@simbo/brand`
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

- Set the effective date of the [usage policy](../BRAND-USAGE.md) to the day of
  the release.

- Create the repository `simbo/brand` with issues turned on, and install the app
  `simbo` on it. Add the environment `release`, limited to the branch `main` and
  the tags `v*.*.*`, with the variable `SIMBO_GITHUB_APP_CLIENT_ID` and the
  secret `SIMBO_GITHUB_APP_PRIVATE_KEY`. Apply the repository settings.

- Push, then apply the repository settings once more: code scanning can only be
  set up once the repository has code. The first runs of the release and publish
  workflows make `1.0.0`; check the release, its brand kit, its checksum, and
  its build provenance.

## Criteria for `1.0.0`

- Every phase up to the brand guide is done.
- Every file in the brand kit is documented.
- The guides are complete.
- No review leaves a must open.

## After `1.0.0`

To be done once the release is checked:

- Require pull requests for `main`, with the app `simbo` allowed to bypass, and
  restrict creating tags `v*.*.*` to the app, with the owner allowed to bypass.

- Let Dependabot update the npm dependencies as well, not only the GitHub
  Actions.

- Update TypeScript to version 7, a major update of the tooling only.

- Upload the organization avatar, the social previews, and the bot avatars.

- Add the badges for the CI status and the published version to the README.

- Turn on immutable releases.

- Check the titles of pull requests with commitlint in the workflow **Checks**,
  since they become the commit messages on `main`.

- Keep the repository settings with the action for repository settings in
  `simbo-actions` once it exists, instead of applying them by hand.

- Move what stays true into the guides or the README, such as that releases are
  immutable. Then remove this section, the section before `1.0.0`, and the
  criteria for `1.0.0`; phase 10 stays in the table as done.

## Beyond This Repository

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

- **Social preview generator:** a page in the browser, without a backend, that
  reads the repositories of the owner from GitHub with a fine-grained token. It
  shows new and recently changed ones and those without a social preview of
  their own first. It renders their previews by the rules of the
  [graphics](graphics.md#github-social-previews) for download. GitHub has no API
  for uploading them, so that stays a step by hand.
