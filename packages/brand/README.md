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
| [`lib/`](lib/)                       | Shared code of the build scripts                                                |
| [`kit/`](kit/README.md)              | The scripts that pack the brand kit, and its README                             |
| [`BRAND-USAGE.md`](BRAND-USAGE.md)   | Usage policy for showing the brand assets                                       |
| [`LICENSE.md`](LICENSE.md)           | The licenses                                                                    |

## Development

### Requirements

Node.js (see [`.nvmrc`](.nvmrc)) and pnpm (see `packageManager` in
[`package.json`](package.json)).

### Setup

```sh
git clone https://github.com/simbo/brand.git
cd brand
pnpm install
```

### Checks

```sh
pnpm run preflight
```

`pnpm run preflight` lints (ESLint), checks formatting (Prettier), types
(TypeScript), and spelling (CSpell), runs the tests (Vitest), and checks that
the generated files match their sources. Commit messages follow Conventional
Commits and are checked by commitlint. CodeQL runs on GitHub;
[`MAINTAINING.md`](MAINTAINING.md#code-scanning) shows how to run it locally.

### Build and Release

- `pnpm run generate` rebuilds the artwork, the avatar, the bots, and the
  graphics from their sources.

- `pnpm run build` packs the brand kit into `dist/`, the content of the npm
  package `@simbo/brand`: the ready-made files, the brand guide with its
  decisions and figures, and the README showcase.

- **Changesets:** A pull request that changes the brand needs a changeset.
  Tooling, workflows, and tests alone need none; the check lists their paths in
  [`checks.yml`](.github/workflows/checks.yml), and every other path counts as
  the brand.

- **Release:** A green run of the checks on `main` with pending changesets
  starts the release of the checked commit. It integrates the changesets, and
  `simbo[bot]` commits the version and the changelog with the tag `v<VERSION>`.
  The tag publishes the GitHub release with the brand kit, its checksum, and its
  build provenance; packing points the links of the brand kit's README to that
  tag. Building and releasing run in separate jobs, so the app's key never meets
  installed code ([0025](docs/decisions/0025-automation-acts-as-the-bots.md)).
  Before the commit, the release checks that nothing but these changes is in it.

- **Verification:** Check a downloaded brand kit with
  `sha256sum --check SHA256SUMS` and
  `gh attestation verify simbo-brand-kit-v<VERSION>.zip --repo simbo/brand`.

- **Failed releases:** [`MAINTAINING.md`](MAINTAINING.md) explains how to
  recover.

- **Secrets:** Gitleaks scans the commits of every pull request and push, and
  the whole history every week.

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
