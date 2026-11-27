# Graphics

> **Status:** Accepted.  
> Decided in [0012](decisions/0012-readme-structure-per-type.md) and
> [0027](decisions/0027-graphics-from-the-artwork-and-the-fonts.md), based on
> the positions of the [system](system.md#brand-architecture)
> ([0024](decisions/0024-brand-architecture.md)).

Ready-made files for organizations, repositories, and READMEs, in
[`graphics/`](../graphics/). Every file is generated; the sources are in
[`graphics/source/`](../graphics/source/).

## README Files

| File                      | Use                                                             |
| ------------------------- | --------------------------------------------------------------- |
| `readme/title-symbol.svg` | Symbol in C44 with a gap, before the title of a branded README  |
| `readme/lockup.svg`       | Lockup in ink and light, at the end of root and profile READMEs |

`readme/showcase.svg` is the lockup with its construction. It is generated for
the README of this repository only and is not part of the brand kit. It shows
the discs, the cut, and the shift of the symbol. For the wordmark, it shows the
cuts of the `s`, the circles of the round forms, the stroke, the lines, and the
spacing.

The title symbol is the symbol in C44, which works on light and dark pages
alike. It has a gap of 0.14 of its height on the right, as wide as the cut in
the disc. With the one space that follows it in the heading, the symbol keeps
the same distance to the title in every README, about 11 to 14px at 24px. It
needs no non-breaking spaces. The lockup is a copy of the documentation file of
the artwork. It switches between ink and light with the color scheme of the page
or, depending on the browser, of the system. Their names stay stable, so READMEs
can rely on them; the [conventions](conventions.md#symbol-and-lockup-in-readmes)
show how to embed them.

## Branded Title

The symbol with the name of a branded project, set in Source Sans 3 Semibold, as
the social previews show it. The symbol reaches from the baseline to the
ascender of the name and keeps the space between symbol and word of the lockup.
The wordmark never stands next to set text
([system](system.md#the-wordmark-and-set-text)).

A branded title keeps the cap height of its name as clear space on every side.
Its minimum height is 20px, from the ascender to the baseline of the name; below
that, the symbol stands alone.

## GitHub Social Previews

<img alt="The branded social preview of Simbo’s Packages: the symbol and the name Simbo’s Packages, the description 'A monorepo for my npm packages.', and the address github.com/simbo/packages, in white on C44" width="640" src="../graphics/github-social-previews/simbo-packages.png" />

Every repository gets a social preview by the position of its project
([system](system.md#brand-architecture)). The previews are made for GitHub, the
only platform they serve so far: 1280 × 640px and below 1MiB, as GitHub asks
for. They show no version. These rules apply to every social preview until
another platform needs other formats.

| Position    | Ground                                  | Content                                                                       |
| ----------- | --------------------------------------- | ----------------------------------------------------------------------------- |
| Branded     | C44, everything in white                | Branded title, description, address                                           |
| Generic     | Primer light by default, or Primer dark | Name, description, address; the lockup in the corner                          |
| Independent | The project's own design                | Whatever its design shows; the lockup laid over it, in the lower-right corner |

### Text

The text of branded and generic previews stands left-aligned, 120px from the
left and right edges, and at least 80px from the lower edge.

**Branded:** The block is centered vertically, 12px above the geometric middle,
so it sits on the optical one. Its top never comes closer than 120px to the
upper edge; a block too high for that starts at 120px and grows downward.

**Generic:** The top of the name stands 120px below the upper edge, and the
block grows downward. The address keeps twice the height of the lockup free
between its descenders and the lockup. Where the block would reach into that
space, it moves up, to no less than 80px from the upper edge.

| Line        | Type                        | Size                                         | Rule                                                       |
| ----------- | --------------------------- | -------------------------------------------- | ---------------------------------------------------------- |
| Name        | Source Sans 3 Semibold, −1% | Cap height 72px                              | Steps down to 64, 56, and 48px, then breaks onto two lines |
| Description | Source Sans 3 Regular       | Cap height 26px (40px type), line height 1.4 | At most two lines; steps down once to cap height 24px      |
| Address     | Fira Code Medium            | Cap height 22px                              | Without protocol, such as `github.com/simbo/packages`      |

- The name of a branded project is its title, the display name where it has one,
  such as Simbo’s Packages; the symbol hangs before it as the branded title. The
  description and the address align with the name, not with the symbol; the
  indent follows the size of the name.

- The description is the [description](conventions.md#description) of the
  project, word for word. A description that still carries an emoji from before
  the conventions loses it in the preview; any other character the typefaces
  lack fails the build.

- The address is the canonical one: the repository on GitHub, or the domain of a
  website.

- A long name breaks where the two lines are most even, after a space or a
  hyphen; the hyphen stays at the end of the first line. Its baselines are 1.65
  times its cap height apart.

- A long description breaks at the space where its two lines are most even. If
  it needs more than two lines, or the block is too high, it steps down from a
  cap height of 26 to 24px, with the same line height.

- The address is always smaller than the description.

- A long address may reach beyond the column of the text, up to 80px from the
  right edge. Beyond that, it steps down to a cap height of 20, then 18px.

- The space from the baseline of the name to the top of the description equals
  the cap height of the name, so its descenders keep their space. The last
  baseline of the description and the address are 80px apart.

- What does not fit fails the build. That is a name too long for two lines, a
  description longer than two lines, an address too long for one line at 18px,
  or a block too high. The text gets shorter; the preview does not adapt.

### Colors

| Element     | Branded | Generic light | Generic dark | Token of Primer   |
| ----------- | ------- | ------------- | ------------ | ----------------- |
| Ground      | C44     | `#f6f8fa`     | `#151b23`    | `bgColor-muted`   |
| Name        | White   | `#1f2328`     | `#f0f6fc`    | `fgColor-default` |
| Description | White   | `#59636e`     | `#9198a1`    | `fgColor-muted`   |
| Address     | White   | `#0969da`     | `#4493f8`    | `fgColor-accent`  |
| Lockup      | —       | Ink           | Light        | —                 |

All text passes 4.5:1 (WCAG 2.2); white on C44, at 4.69:1, has the least margin.
By APCA, the description and the address of the dark generic preview are the
weakest when feeds scale them down.

Generic previews are not brand graphics: they follow Primer, major version 11,
whose tokens the build reads from Primer Primitives. The values above are those
of the installed version; a change fails the check of the graphics.

### Lockup

Generic and independent previews carry the lockup in the lower-right corner:

- 36px high, 80px from the right and the lower edge

- twice its height free above it; the text moves up to keep it free

- ink or light by the ground, on pictures also white, never C44, with a contrast
  of at least 3:1

It stands outside the column of the text, which ends 120px from the right edge:
it is a maker's mark in the corner, not a line of the text.

The picture of an independent project:

- is 2:1 and at least 1280 × 640px; anything else fails the build

- leaves the corner of the lockup calm: 80px from the right and lower edge, the
  lockup and its clear space of 0.67 times its height

- gives the tone of the lockup a contrast of at least 3:1 to every pixel under
  the lockup and its clear space

The build checks the contrast. If no tone reaches it, the picture changes. The
lockup gets no shadow, plate, or ground of its own.

Feeds scale previews down to about 40%, which takes the lockup below its
[minimum size](artwork.md#minimum-sizes). There, it is accepted as the maker's
mark. Branded previews carry no lockup; the branded title already shows the
symbol.

### Files

| Folder                                | Contents                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `github-social-previews/`             | Branded previews, as PNG and SVG, named by the owner, see below          |
| `github-social-previews/generic/`     | Generic previews, as PNG and SVG, named after their repositories         |
| `github-social-previews/independent/` | Independent previews, as JPEG, named after their repositories            |
| `source/pictures/`                    | The pictures of the independent projects, as their projects deliver them |

The branded previews are named by the owner, not after their repositories:

| File                    | Project                 | Address                            |
| ----------------------- | ----------------------- | ---------------------------------- |
| `simbo-actions-actions` | Simbo’s Actions         | `github.com/simbo-actions/actions` |
| `simbo-actions-profile` | Simbo’s Actions Profile | `github.com/simbo-actions/.github` |
| `simbo-brand`           | Simbo’s Brand           | `github.com/simbo/brand`           |
| `simbo-github-profile`  | Simbo’s GitHub Profile  | `github.com/simbo/simbo`           |
| `simbo-packages`        | Simbo’s Packages        | `github.com/simbo/packages`        |
| `simbo-website`         | Simbo’s Website         | `simbo.de`                         |

The generic previews are named after their repositories and use the light theme
of Primer:

| File                      | Address                                    |
| ------------------------- | ------------------------------------------ |
| `css-reset-and-normalize` | `github.com/simbo/css-reset-and-normalize` |

The independent previews are named after their repositories:

| File     | Picture       | Lockup | Address           |
| -------- | ------------- | ------ | ----------------- |
| `magawa` | `magawa.webp` | Light  | `simbo.de/magawa` |

The picture of Magawa was made for the project by its owner with an image
generator.

Until a generator makes them, previews of every position are made on request
from these rules and kept here, independent ones with their pictures.

Upload the file under **Settings** > **General** > **Social preview** of the
repository.

## Organization Avatar

`organization-avatar.png` is the square app icon at 1024px: the avatar of every
organization of a branded project, such as `simbo-actions`. GitHub rounds the
corners itself.

## Build

```sh
pnpm run generate:graphics
```

The build reads the lockup and the symbol from the artwork, the colors from the
[tokens](tokens.md) and from Primer Primitives, and the glyphs from the fonts in
[`fonts/`](../fonts/). Names and descriptions are set in Source Sans 3,
addresses in Fira Code.

The build shapes text with HarfBuzz (`harfbuzzjs`), the shaping engine of most
browsers, so kerning and the ligatures of Fira Code apply as they do on screen.
It sets the text as outlines and renders the PNG files from the SVG files with
`sharp`. Independent previews are the projects' pictures, cropped to 1280 ×
640px, with the lockup laid over them and saved as JPEG.

A new branded or generic preview needs only the name, the description, and the
address in [`graphics.ts`](../graphics/source/graphics.ts). A new independent
preview needs the picture of its project in `graphics/source/pictures/` and its
tone in [`graphics.ts`](../graphics/source/graphics.ts). The picture must be the
owner's own work, with no material of others in it, since the preview becomes a
brand asset. `stampLockup` in [`build.ts`](../graphics/source/build.ts) lays the
lockup over the picture and checks its size and the contrast of the tone. The
tests check that the build reproduces every file byte for byte.
