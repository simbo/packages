# Artwork

> **Status:** Accepted.  
> Decided in [0014](decisions/0014-wordmark-with-an-even-stroke.md),
> [0015](decisions/0015-symbol-a-disc-cut-and-shifted.md),
> [0016](decisions/0016-applications-of-the-symbol.md),
> [0017](decisions/0017-lockup-clear-space-and-minimum-sizes.md),
> [0018](decisions/0018-neutral-tones-of-the-artwork.md), and
> [0019](decisions/0019-terms-of-the-artwork.md).  
> How the artwork was found is in the
> [exploration](../artwork/exploration/README.md).

## Symbol

![The symbol: a disc, cut once and shifted along the cut](../artwork/symbol.svg)

The symbol is a disc, cut once and shifted along the cut. The halves stay close
enough to remain one disc: a whole, slightly out of line, not broken. The cut
runs perpendicular to the cut of the `s` in the wordmark. The step falls from
left to right on purpose: next to the wordmark it leads into the word.

All measures of the artwork are in its own units, where the x-height of the
wordmark is 100 units.

| Measure | Value                                       | In strokes of 20 |
| ------- | ------------------------------------------- | ---------------- |
| Radius  | 80                                          | 4                |
| Cut     | 23° from the vertical, the top leaning left | —                |
| Gap     | 24                                          | 1.2              |
| Shift   | 38.83, the gap times the golden ratio       | 1.942            |

![Construction of the symbol](../artwork/figures/symbol-construction.svg)

## Wordmark

![The wordmark with its lines: baseline, x-height 100, and the ascender of the b 48 above it](../artwork/figures/wordmark-construction.svg)

The wordmark `simbo` is constructed from circles, ellipses, and straight lines
with one stroke weight everywhere and on every ground: 20 at an x-height of 100.
It exists only within the lockup, never alone, and has no file of its own.

| Measure        | Value                                                                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stroke         | 20, the base of the symbol's measures                                                                                                                          |
| Lines          | Baseline, x-height 100 above it, ascender of the `b` 48 above the x-height                                                                                     |
| Round forms    | The `o` and the bowl of the `b`: one circle, 3 above the x-height and 2 below the baseline; the arches of the `m` 1.5 above                                    |
| `s`            | An `8` of two ellipses, stretched by 1.3, the lower one 1.1 times the upper; 5 above the x-height and 2 below the baseline                                     |
| Terminals      | Top cut at 23° from the horizontal, perpendicular to the cut of the symbol; bottom ending 5° before the horizontal, measured on the ellipse before its stretch |
| Dot of the `i` | A quarter of the `o` across, 26.25; its center on the golden section of the ascender space, 48 / φ = 29.67 above the x-height                                  |
| Spacing        | 20 from `s` to `i`, 24 from `i` to `m`, 22 from `m` to `b`, 14 from `b` to `o`, between the outer edges                                                        |

The outer radius of the `o`, 52.5, recurs as the space between symbol and word
in the lockup; a quarter of the `o` is the dot of the `i`.

## Lockup

![simbo](../artwork/lockup.svg)

The lockup sets the symbol and the wordmark side by side, for headers, footers,
and every other format. There is only this one. The corners of the symbol sit on
the ascender of the `b` and on the baseline, 52.5 before the word. Where a
format is too small or too narrow for it, the symbol stands alone.

The lockup is used as it is, never rebuilt or rescaled in parts.

![Construction of the lockup](../artwork/figures/lockup-construction.svg)

The solid lines mark the ascender and the baseline, the space of 52.5 between
symbol and `s`, and the extents. The dashed line is the clear space of 100.

## Colors

Ink and light are measured from the avatar; white is a role of its own
([0018](decisions/0018-neutral-tones-of-the-artwork.md)).

| Name  | Hex       | Use                                                                                                                     | Print                                            |
| ----- | --------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Ink   | `#000000` | Artwork on light grounds                                                                                                | K100, Pantone Black C                            |
| Light | `#EBEBEB` | Artwork on dark grounds such as `#0d1117`                                                                               | Not printed; white ink, foil, or blind embossing |
| White | `#FFFFFF` | Artwork on C44, on pictures, and on dark print grounds                                                                  | Paper white or white ink                         |
| C44   | `#CC4444` | Symbol and lockup on light and dark grounds, such as the favicon and the symbol in READMEs; the ground of the app icons | See [print](#print)                              |

On C44, the symbol and the lockup are always white, never dark gray. The lockup
stays in one color. On mid-tone grounds, the artwork takes the tone with the
highest contrast, at least 3:1. On pictures, such as photos, illustrations, or
multicolored graphics, it takes ink, light, or white, whichever fits the
picture, at least 3:1.

The symbol and the lockup may be C44 where they stand alone, such as a favicon
or the symbol before the title of a README. They may also be C44 wherever the
surroundings are fully branded, such as the header or footer of a branded
website or a slide of the brand. Generic and independent surroundings never use
C44 for the artwork, apart from the icons of the symbol that a generic website
inherits. The lockup in the corner of their graphics is ink, light, or white.

## Clear Space

Clear space is measured from the extents of the artwork. It is never part of a
file. The share of the file height lets the rule be applied without knowing the
units of the artwork.

| Artwork                                                  | Clear space       | Share of the file height |
| -------------------------------------------------------- | ----------------- | ------------------------ |
| Lockup                                                   | 100, the x-height | 0.67                     |
| Lockup in a row with logos or a menu, such as a logo bar | At least 52.5     | At least 0.35            |
| Symbol alone                                             | 60, 3 strokes     | 0.35                     |

A row with the reduced clear space holds no running text.

![Clear space of the symbol](../artwork/figures/symbol-clear-space.svg)

## Minimum Sizes

| Artwork | Minimum height               |
| ------- | ---------------------------- |
| Symbol  | 16px, the height of the file |
| Lockup  | 20px, the height of the file |

Below 20px, the symbol stands alone.

Two cases fall below on purpose. In the favicon at 16px, the symbol is about
14px high ([0016](decisions/0016-applications-of-the-symbol.md)). The lockup in
the corner of a social preview is 36px high at full size
([graphics](graphics.md#lockup)). Feeds that scale the preview down take it
below 20px, which is accepted for the maker's mark.

For print, see [print](#print).

## Print

No print is planned. These notes prepare one; nothing here has been checked on
paper.

- **C44:** Convert `#CC4444` from sRGB with the profile of the print, such as
  PSO Coated v3 for coated offset paper, with relative colorimetric intent. As a
  guide, the generic CMYK profile of macOS gives C5 M85 Y72 K4. Pantone 1797 C
  and 7619 C are the nearest candidates for a spot color; choose against a
  physical guide.

- **Ink:** K100, without a rich black, so small artwork stays sharp.

- **Light:** not printed; white ink, foil, or blind embossing instead.

- **Minimum heights:** Start from 5mm for the symbol and 6mm for the lockup.

- **Corners:** Below about 10mm, production files may round the 90° corners of
  the symbol by the smallest radius the process holds, about 0.1mm. Confirm it
  on the proof and record it.

- **Before the first print:** Get a proof, confirm the color and the minimum
  heights on it, and record the result.

## Icons

| File                                                                                                               | Use                                                    |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| [`favicon.svg`](../artwork/icons/favicon.svg)                                                                      | Browser tabs, the symbol in C44                        |
| [`favicon.ico`](../artwork/icons/favicon.ico)                                                                      | Fallback with 32 and 48px                              |
| [`app-icon.svg`](../artwork/icons/app-icon.svg)                                                                    | App icon, C44 rounded square                           |
| [`app-icon-square.svg`](../artwork/icons/app-icon-square.svg)                                                      | Platforms that round the corners                       |
| [`app-icon-512.png`](../artwork/icons/app-icon-512.png), [`app-icon-1024.png`](../artwork/icons/app-icon-1024.png) | Uploads that need a bitmap of the rounded app icon     |
| [`apple-touch-icon.png`](../artwork/icons/apple-touch-icon.png)                                                    | iOS home screen, 180px                                 |
| [`profile.svg`](../artwork/icons/profile.svg)                                                                      | Surfaces that crop round, the symbol in light on black |

Where the symbol stands in a container, the container is a square or a rounded
square, with the disc at half the side. A surface that may crop the image round
gets `profile.svg`, with the disc at 0.45 of the side. Its neutral tones and the
smaller disc keep the crop from reading as a designed circle. The app icons in
C44 are never given to such a surface. Avatars of GitHub organizations count as
square, since GitHub shows them with rounded corners; round crops by other tools
are accepted.

`app-icon-square.svg` has a PNG version as the
[organization avatar](graphics.md#organization-avatar), for uploads to platforms
that round the corners. Further PNG versions are made when a platform needs one.
Icons for a web manifest are not provided yet.

A website links the icons like this:

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

## Files

The SVG files directly in [`artwork/`](../artwork/) follow the color scheme of
the viewer and are meant for documentation. For production,
[`artwork/colorways/`](../artwork/colorways/) has the symbol and the lockup in
ink, light, white, and C44, named `<ARTWORK>-<COLOR>.svg`. `<ARTWORK>` is
`symbol` or `lockup`; `<COLOR>` is `ink`, `light`, `white`, or `c44`. The symbol
in C44 also comes as PNG, 512 and 1024px wide, named `symbol-c44-<WIDTH>.png`,
for uploads that need a bitmap. The wordmark has no file of its own. All files
are tight to their extents; the SVG files are filled paths.

Inside an SVG embedded as an image, `prefers-color-scheme` may follow the
operating system instead of the theme chosen on GitHub, depending on the
browser. Where the theme matters, use `<picture>` with explicit colorways
instead of the documentation files. In Chromium-based browsers, the figures of
the brand guide follow the theme chosen on GitHub. Where a browser follows the
system instead and the two differ, view them in the
[colorways](../artwork/colorways/).

Inline, use the colorways only; they need an accessible name, such as
`role="img"` and `aria-label="simbo"`. Embedded as an image, the `alt` text
gives it.

Using the files of the artwork to refer to Simon Lepel or his projects is
allowed as the [brand usage policy](../BRAND-USAGE.md) describes.

The build is in [`src/artwork/`](../src/artwork/), described with its bitmaps in
[`artwork/source/`](../artwork/source/README.md).

## Misuse

| Never                                                                                                              | Example                                                                              |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Mirror the symbol: it becomes another sign, close to a registered mark, and its step no longer leads into the word | ![The symbol, mirrored](../artwork/figures/misuse-mirrored.svg)                      |
| Rotate it: it becomes a plain `S` or a tilde                                                                       | ![The symbol, rotated by 90°](../artwork/figures/misuse-rotated.svg)                 |
| Outline it                                                                                                         | ![The symbol as an outline](../artwork/figures/misuse-outlined.svg)                  |
| Give one half a second color                                                                                       | ![The symbol with one half in C44](../artwork/figures/misuse-two-colors.svg)         |
| Place it in a circle                                                                                               | ![The symbol in a circle](../artwork/figures/misuse-circle.svg)                      |
| Place it on a C44 circle: a prohibition sign                                                                       | ![The symbol in white on a C44 circle](../artwork/figures/misuse-c44-circle.svg)     |
| Change its size inside a lockup                                                                                    | ![The lockup with an enlarged symbol](../artwork/figures/misuse-rescaled-lockup.svg) |
| Set a lockup in two colors                                                                                         | ![The lockup with the symbol in C44](../artwork/figures/misuse-two-tone-lockup.svg)  |
| Use the wordmark without the symbol                                                                                | ![The wordmark without the symbol](../artwork/figures/misuse-wordmark-alone.svg)     |

Also never show the symbol as a capsule or pill or next to a second half. Never
animate the halves in a loop or use the symbol as a loading indicator. Never set
the lockup in dark gray on C44.

Never stretch, skew, crop, or redraw the artwork, and never change the gap, the
shift, or the angle of the symbol. Never set `simbo` from a typeface or in
capitals in place of the wordmark, color single letters, rotate the lockup, or
add shadows, gradients, or outlines.

Never join the lockup with set text into a name, a title, or a sentence, such as
the lockup followed by a project name. A branded project shows the symbol with
its name, the [branded title](graphics.md#branded-title).

Motion, where there is any, is a single opening of the disc along the cut
([0016](decisions/0016-applications-of-the-symbol.md)).
