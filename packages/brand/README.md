# <img alt="" src="graphics/readme/title-symbol.svg" height="24"> Simbo’s Brand

> The personal brand of Simon Lepel (Simbo).

The maker's mark of the work published as Simbo, and everything around it.  
Kept in one versioned place, so every project builds on the same source.

<img alt="The lockup of Simbo with the lines of its construction: the symbol, radius 80, cut at 23°, gap 24, shifted by the gap times φ; the wordmark with stroke 20, x-height 100, its round forms, the cuts of the s, and the spacing" src="graphics/readme/showcase.svg" width="100%">

## Contents

The [brand guide](docs/README.md) is the entry: the pages in reading order, a
table of tasks, and the rules for assistants.

| Path                                 | Contents                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| [`docs/`](docs/README.md)            | The brand guide                                                                 |
| [`docs/decisions/`](docs/decisions/) | Decision records for every basic decision                                       |
| [`artwork/`](artwork/)               | Artwork, colorways, icons, figures of the brand guide, sources, and exploration |
| [`avatar/`](avatar/)                 | Avatar files, icons, web versions, and the exports they are built from          |
| [`bots/`](bots/)                     | Avatars of the bots and the exports they are built from                         |
| [`graphics/`](graphics/)             | Social previews, README files, the organization avatar, and their sources       |
| [`tokens/`](tokens/)                 | The design tokens in the DTCG format                                            |
| [`fonts/`](fonts/)                   | Source Sans 3 and Fira Code in the weights of the brand                         |
| [`src/`](src/)                       | The code: the builds, their shared code, and the packing of the brand kit       |
| [`kit/`](kit/README.md)              | The README of the brand kit                                                     |
| [`BRAND-USAGE.md`](BRAND-USAGE.md)   | Usage policy for showing the brand assets                                       |
| [`LICENSE.md`](LICENSE.md)           | The licenses                                                                    |

## Installation

```sh
pnpm add @simbo/brand
```

## Usage

The package holds files only, no code. Its exports resolve their paths:

```js
const tokens = import.meta.resolve('@simbo/brand/tokens');
const symbol = import.meta.resolve('@simbo/brand/artwork/symbol.svg');
```

The [README of the brand kit](kit/README.md) lists every file. Within a major
version, the names and paths of the ready-made files and the export
`@simbo/brand/tokens` stay stable. The guide, the decisions, the figures, and
the exploration come with them to be read; their paths may change in a minor
version.

## Development

The brand is the workspace `packages/brand` of the monorepo
[`simbo/packages`](../../README.md), whose README describes the setup and the
checks of all workspaces.

### Checks

```sh
pnpm --filter @simbo/brand run check
pnpm --filter @simbo/brand run test
```

`check` lints (ESLint), checks the types (TypeScript), and checks that the
generated files match their sources; `test` runs the tests (Vitest). The checks
of the monorepo add the package archive (`check:pack`), formatting (Prettier),
and spelling (CSpell).

### Build and Release

- `pnpm run generate` rebuilds the artwork, the avatar, the bots, and the
  graphics from their sources.

- `pnpm run build` packs the brand kit into `dist/`, the content of the npm
  package `@simbo/brand`. It holds the ready-made files, the brand guide with
  its decisions and figures, the exploration of the artwork, and the README
  showcase. `dist/` gets a manifest of its own and is published as the root of
  the package, so the README of the brand kit is the one npm shows.

- **Changesets:** A change that users of the brand notice needs a changeset for
  `@simbo/brand`; scripts and tests alone get one for `packages-changelog`.

- **Release:** The release of the monorepo tags `@simbo/brand/v<VERSION>`,
  attaches the tarball of the package with its checksums to the GitHub release,
  and publishes the tarball to npm. From the second release on, it reaches npm
  through trusted publishing, with its provenance. Packing points the relative
  links that leave the package, and the links of the design tokens, to that tag.

- **Verification:** Check a downloaded tarball with
  `sha256sum --check SHA256SUMS`, and, from the second release on, the
  provenance of an installed version with `npm audit signatures`.

## License

- **Code:** [MIT © Simon Lepel](https://simbo.mit-license.org/@2026).

- **Texts:**
  [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) © Simon
  Lepel.

- **Brand assets:** © Simon Lepel, all rights reserved; references to Simbo
  follow the [usage policy](BRAND-USAGE.md).

- **Other image files:** © Simon Lepel, all rights reserved.

- **Fonts:** [SIL Open Font License 1.1](https://openfontlicense.org) © their
  authors.

The full texts are in [`LICENSE.md`](LICENSE.md).

---

<a href="https://simbo.de"><img alt="simbo" src="graphics/readme/lockup.svg" height="24"></a>
