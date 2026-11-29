<!--
  Packed as README.md at the root of the brand kit.
  Links and image sources are relative to this file in the repository. Packing keeps those to files in the brand kit
  relative and points the others to the release tag.
-->

# <img alt="" src="../graphics/readme/title-symbol.svg" height="24"> Simbo’s Brand Kit

The artwork, the avatar, the bot avatars, the graphics, and the design tokens of
the brand of Simon Lepel (Simbo), as ready-made files. It holds every file that
the projects of Simbo use or that is uploaded elsewhere. The image files follow
the [usage policy](../BRAND-USAGE.md); the design tokens are under the MIT
license.

The brand guide and the reasoning behind every decision come with it, in
[`docs/`](../docs/README.md), with the figures the guide shows and the
exploration of the artwork. The sources are in the workspace
[`packages/brand`](../) of `simbo/packages`.

## Usage

```sh
pnpm add @simbo/brand
```

Every file resolves as `@simbo/brand/<PATH>`; the design tokens also as
`@simbo/brand/tokens`:

```js
const tokens = import.meta.resolve('@simbo/brand/tokens');
const symbol = import.meta.resolve('@simbo/brand/artwork/symbol.svg');
```

## Contents

| Path                                                | Contents                                                                                             |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `avatar/simbo-avatar.png`                           | Standard avatar, 512px, square                                                                       |
| `avatar/simbo-avatar-round.png`                     | Standard avatar, 512px, round                                                                        |
| `avatar/simbo-avatar-large.png`                     | Large avatar, 2048px, square, for press, print, and large displays                                   |
| `avatar/simbo-avatar-large-round.png`               | Large avatar, 2048px, round                                                                          |
| `avatar/icons/`                                     | Favicons and touch icon of the avatar, for pages about Simon Lepel himself                           |
| `avatar/web/`                                       | AVIF, WebP, and PNG versions for websites, with examples                                             |
| `artwork/symbol.svg`                                | Symbol                                                                                               |
| `artwork/lockup.svg`                                | Symbol and wordmark side by side                                                                     |
| `artwork/colorways/*.svg`                           | Symbol and lockup in ink, light, white, and C44, for production                                      |
| `artwork/colorways/*.png`                           | Symbol in C44, 512 and 1024px wide, for uploads                                                      |
| `artwork/icons/`                                    | Favicons, app icons as SVG and as PNG of 512 and 1024px, a touch icon, and a version for round crops |
| `bots/`                                             | Avatars of `simbo[bot]` and `simbo-actions[bot]`, square and round, 512 and 1024px                   |
| `graphics/github-social-previews/*.png`             | Social previews of the branded projects, 1280 × 640px                                                |
| `graphics/github-social-previews/generic/*.png`     | Social previews of generic projects, 1280 × 640px                                                    |
| `graphics/github-social-previews/*.svg`             | Vector versions of the branded social previews                                                       |
| `graphics/github-social-previews/generic/*.svg`     | Vector versions of the generic social previews                                                       |
| `graphics/github-social-previews/independent/*.jpg` | Social previews of independent projects, 1280 × 640px                                                |
| `graphics/organization-avatar.png`                  | Avatar of the organizations of branded projects, 1024px                                              |
| `graphics/readme/*.svg`                             | Symbol in C44 and lockup in ink and light for READMEs, and the showcase of the artwork               |
| `tokens/simbo-brand.tokens.json`                    | Brand color, colors of the artwork, and minimum sizes, in the DTCG format                            |
| `docs/`                                             | The brand guide and the decision records, as Markdown                                                |
| `artwork/figures/`                                  | Figures of the brand guide, such as constructions and misuses; not for use                           |
| `artwork/exploration/`                              | The way to the symbol and the wordmark, in rounds of drafts; not for use                             |
| `README.md`                                         | What the brand kit holds, and its rules in short                                                     |
| `BRAND-USAGE.md`                                    | What the files may be used for                                                                       |
| `LICENSE.md`                                        | The licenses                                                                                         |
| `CHANGELOG.md`                                      | The changes of every release                                                                         |
| `package.json`                                      | The manifest of the npm package                                                                      |

The names and paths of the ready-made files stay stable within a major version.
`docs/`, `artwork/figures/`, and `artwork/exploration/` are there to be read;
their paths may change in a minor version.

The SVG files directly in `artwork/` follow the color scheme of the viewer and
are meant for documentation. For production, use the files in
`artwork/colorways/`. Inline, use the colorways only; they need an accessible
name, such as `role="img"` and `aria-label="simbo"`. Embedded as an image, the
`alt` text gives it.

## Rules in Short

- Use every file unchanged: no recoloring, cropping, stretching, rotating,
  outlining, or filters. The square avatar, the square bot avatars, and the
  organization avatar may be shown in a round crop.

- Ink `#000000` on light grounds, light `#EBEBEB` on dark grounds, white
  `#FFFFFF` on C44 `#CC4444` and on dark print grounds. On mid-tone grounds, the
  tone with the highest contrast; on pictures, such as photos, illustrations, or
  multicolored graphics, ink, light, or white; at least 3:1 in every case. C44
  for the artwork where it stands alone, such as a favicon or the symbol of a
  README, or in fully branded surroundings. Generic and independent surroundings
  never use C44 for the artwork, apart from the inherited icons of the symbol.
  The wordmark never stands without the symbol.

- Keep clear space as a share of the file height: 0.67 around the lockup and
  0.35 around the symbol alone. A branded title keeps the cap height of its
  name.

- Minimum heights: symbol 16px, lockup 20px, avatar 64px. A branded title keeps
  20px from the ascender to the baseline of its name.

- Never place the symbol in or on a circle; for surfaces that crop round, use
  `artwork/icons/profile.svg`.

The full rules are in the guides for the [artwork](../docs/artwork.md), the
[avatar](../docs/avatar.md), the [system](../docs/system.md) with the bots and
the positions, the [graphics](../docs/graphics.md), and the
[design tokens](../docs/tokens.md).

## License

- **Design tokens and code examples:**
  [MIT © Simon Lepel](https://simbo.mit-license.org/@2026).

- **Texts:**
  [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) © Simon
  Lepel.

- **Brand assets:** © Simon Lepel, all rights reserved; references to Simbo
  follow the [usage policy](../BRAND-USAGE.md).

- **Figures, exploration, and showcase:** © Simon Lepel, all rights reserved;
  they are not brand assets.

The full texts are in [`LICENSE.md`](../LICENSE.md).

---

<a href="https://simbo.de"><img alt="simbo" src="../graphics/readme/lockup.svg" height="24"></a>
