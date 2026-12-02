# Symbol Exploration

How the symbol was found. The [exploration overview](../README.md) explains what
this folder is.

## Round 1: Concepts from Meanings

First, 10 concepts were written down, each derived from a meaning. The meanings
were the positioning ("the things other software stands on", "from foundation to
finish"), the maker's mark, the letters of `simbo`, and the C44 ground. Five
were sketched on a 160 × 160 canvas, in two or three variants each. They were
compared at 16, 32, 64, and 512px on light, dark, and C44 grounds next to the
avatar. One variant per concept is kept here.

| Concept       | Sketch                                        | Idea                                                    | Judgment                                         |
| ------------- | --------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| Resting       | ![Resting](round-1-resting-a.svg)             | A circle rests on a block and sinks in by the overshoot | Rejected: the generic person icon                |
| Fit           | ![Fit](round-1-fit-a.svg)                     | A circle sits in a round seat with a defined gap        | Rejected: the same person icon                   |
| Blank to form | ![Blank to form](round-1-blank-to-form-c.svg) | A square and a circle of equal area: foundation, finish | Rejected: says nothing                           |
| Viaduct       | ![Viaduct](round-1-viaduct-a.svg)             | A block carried on arches                               | Rejected: a viaduct or an `m`, unrelated to work |
| Word shape    | ![Word shape](round-1-word-shape-b.svg)       | The silhouette of `simbo` as a skyline                  | Rejected: not understandable, not beautiful      |

Illustrating a sentence turns a plain shape into a pictogram. The references
that fit, such as Chase, Deutsche Bank, Mitsubishi, and CBS, are strong
constructions whose meaning is given to them, not shown. The next round starts
from the geometry of the [wordmark](../wordmark/README.md) instead.

## Round 2: Constructions from the Wordmark

Round 2 starts from pure geometry and assigns meaning only afterward. The
constructions use the parts of the [final wordmark](../wordmark/README.md) at an
x-height of 100. These are the stroke of 21, the circle of the `o`, the `8` of
two ellipses, the round dot, and the 23° cut. The `8` may serve as construction,
but never as a message such as a byte or infinity.

Every candidate is judged by gut first, then against the criteria of the
[brand core](../../../docs/brand-core.md) and the principles in the
[references](../../../docs/references.md). It is compared at 16, 32, 64, and
512px on light, dark (`#0d1117`), and C44 grounds, next to the
[round avatar](../../../avatar/simbo-avatar-round.png). The symbol has to work
at 16 and 32px; below about 20px, it replaces the wordmark
([0014](../../../docs/decisions/0014-wordmark-with-an-even-stroke.md)).

Of 20 sketched constructions, six were dropped before the comparison because
they read as `0`, `8`, `b`, `P`, a feed icon, or a crescent. Three are kept
here.

| Construction | Sketch                                    | Judgment                                          |
| ------------ | ----------------------------------------- | ------------------------------------------------- |
| Ring, cut    | ![Ring, cut](round-2-ring-cut.svg)        | Rejected: a loading spinner, like most open rings |
| Disc, cut    | ![Disc, cut](round-2-disc-cut.svg)        | Rejected: a traffic sign                          |
| Offset rings | ![Offset rings](round-2-offset-rings.svg) | The most pleasing, but without any association    |

The rest fared the same: concentric arcs read as a copyright sign, ellipses in
rings as an eye, a square around a ring as nothing at all. A circle built from
one stroke is taken by interface icons and signs. Plain geometry alone is not
enough; it needs a rule that makes it specific.

## Round 3: Crops of the Wordmark

Eight square crops of the final wordmark, unchanged, were compared the same way.
Three are kept here.

| Crop                        | Sketch                                                          | Judgment                                      |
| --------------------------- | --------------------------------------------------------------- | --------------------------------------------- |
| Shoulder of the `m`         | ![Shoulder of the m](round-3-shoulder-of-the-m.svg)             | Rejected: reads as a `Y`                      |
| Spine of the `s`            | ![Spine of the s](round-3-spine-of-the-s.svg)                   | Rejected: an `S`, so a monogram               |
| Bowl of the `b` and the `o` | ![Bowl of the b and the o](round-3-bowl-of-the-b-and-the-o.svg) | Rejected: the most independent, still no pull |

A crop either shows enough of a letter to be read as one, or too little to hold
together at 16px.

## Round 4: An `s` with Its Own Construction

An `s` is acceptable only if its construction adds something of its own. Seven
were sketched; each was also set next to the wordmark, where the symbol has to
work as well.

| Construction            | Sketch                                                     | Judgment                                                    |
| ----------------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| Square, split by an `s` | ![Square, split by an s](round-4-square-split-by-an-s.svg) | Interesting alone, but next to the wordmark: `s` beside `s` |
| Disc, cut and shifted   | ![Disc, cut and shifted](round-4-disc-cut-and-shifted.svg) | Kept: a planet, slightly displaced; the 23° cut is in it    |

Two arcs of the `o`, apart or stepped by a stroke, stood too slanted. The `8`
opened to an `s` stayed an `8`. The ring cut at 23° and shifted was liked as
well, the disc a little more, with a larger shift.

The disc was then cut in other directions and shifted both ways along the cut. A
cut rising or falling 23° from the horizontal turned the disc into a tilde as
the shift grew. A cut 23° right of the vertical gave a coffee bean or a plain
`S`. The cut 23° left of the vertical, with the left half shifted up and the
right half down, is the direction to work out.

![Disc, cut 23° left of the vertical and shifted](round-4-disc-cut-left-of-the-vertical.svg)

It allows several readings without showing any of them. The two halves are the
arches of an `s` turned 90° to the right. The gap between them is a mirrored
`z`, or an `i`. The halves are close enough to suggest an `o`, the gap and the
right half recall a `b`, and the two halves side by side an `m`. What remains
open is how far the halves are shifted and how wide the gap is.

A first matrix compared shifts of 1.5 to 2.5 strokes with gaps of 0.5 to 1.25
strokes on a disc of radius 84 (4 strokes). Gaps of 0.5 close up at 16px, gaps
of 1.25 split the disc in two; shifts below 2 look accidental, shifts from 2.5
lose the `o`.

The direction was kept after the research on [similar marks](similar-marks.md).

A second board tested two rules for the proportions. Fitting both halves into a
golden rectangle needs a shift of about 6.5 strokes along the cut or a gap of
about 4 strokes upright. The disc then falls apart into an `S` or two separate
halves. A shift equal to the gap makes the halves fill a square along and across
the cut. At 0.75 and 1 stroke it looks like a crack, at 1.5 strokes it splits.
The golden ratio between shift and gap reads best: a gap of 1 stroke and a shift
of 1.618 strokes. It is slightly calmer than the shift of 2 from the first
matrix.

![Disc, shift to gap in the golden ratio](round-4-shift-to-gap-golden.svg)

These are the chosen proportions: disc radius 4 strokes (84), cut 23° left of
the vertical, gap 1 stroke (21), shift 1.618 strokes (33.98).

### In Use

A third board set the symbol on circles and squares, sharp and rounded, on all
grounds from 128 to 16px. It also showed mock contexts: browser tab, profile
header, feed next to the avatar, home screen, and lockup. It holds.

The disc is cut once and shifted along the cut; the halves stay close enough to
remain one disc: a whole, slightly out of line, not broken. The cut runs
perpendicular to the cut of the `s` in the wordmark, and the shift stands to the
gap in the golden ratio.

The angle and the ratio were chosen by eye among constructed options. The
readings of `s`, `b`, `o`, `i`, and `m` are left for a second look and are not
explained in the guide.

- In a circle the ground between the halves and the edge forms two crescents
  that seem to rotate, strongest at 80% of the circle; that reading must never
  appear.

- Rounded squares work well as app icons.

- Next to the wordmark and as a favicon the symbol stands free, without a
  container, possibly in C44.

### External Review

An external review of the symbol changed the applications, not the direction:

- The symbol never stands in a designed circle. White on a C44 circle reads as a
  prohibition sign, and in any circle the ground forms two rotating crescents.
  Containers are squares or rounded squares; surfaces that crop round get a
  version on a neutral ground with a smaller share.

- Reading the symbol as a pill is unwanted, not an association to keep.

- In a lockup the symbol is scaled so that its two outer corners sit on the
  ascender of the `b` and on the baseline.

- At 16px a gap of 1 stroke barely opens. Instead of a second master for small
  sizes, one master opens the gap for all sizes and keeps the golden ratio.

![Disc, one master for all sizes](round-4-one-master.svg)

The proportions are now: disc radius 4 strokes, cut 23° left of the vertical,
gap 1.2 strokes, shift 1.942 strokes. Up to here a stroke was 21 (radius 84).
When the wordmark settled on one stroke of 20 for every ground, all measures
were restated in strokes of 20: radius 80, gap 24, shift 38.83. The form stays
the same.

Also accepted from the review, to be worked out with the final artwork:

- Sizes follow the disc, not the extents: in an app icon the disc diameter is
  half the side. Clear space is set in
  [clear space and minimum sizes](#clear-space-and-minimum-sizes).

- The favicon is the symbol free-standing in C44, as SVG and ICO.

- Misuse: never mirror, rotate, or outline the symbol, never give one half a
  second color, never animate the halves in a loop.

- The decision on the symbol explains why a turned `s` in a rounded square does
  not conflict with
  [0003](../../../docs/decisions/0003-timeless-and-neutral.md).

- For physical production below about 10mm, the 90° corners may get a small
  radius, about 0.1mm, in production files only; the proof decides.

- Motion, if any, is a single opening of the disc along the cut, never a loop.

- The step falls from left to right on purpose; it leads into the wordmark.

### Similar Marks

The construction is not new: at least two registered marks divide a disc and
shift the halves along the cut, at different angles. The research, the closest
marks, and the associations are in [similar marks](similar-marks.md).

## Final Artwork

This section records the state at the end of phase 4. Later decisions dropped
the wordmark alone and the stacked lockup; the current rules are in the
[artwork guide](../../../docs/artwork.md).

The symbol is drawn as one path of two closed shapes, each a half disc of two
90° arcs and one straight edge, with no clip paths or masks. Each half is a half
disc of radius 80, moved by (18.63, 13.18) from the center; the left half is the
point mirror of the right. The extents are 197.3 × 173.7.

The sketches below are still in strokes of 21.

| Version      | Artwork                                 | Note                                            |
| ------------ | --------------------------------------- | ----------------------------------------------- |
| Final        | ![Final](final.svg)                     | Gap 1.2 strokes, shift 1.942 strokes            |
| Construction | ![Construction](final-construction.svg) | Both discs, the cut, and the vertical as guides |

A negative version with a gap of 26.2 for light on dark was compared at all
sizes and showed no visible gain. The symbol has one file for all grounds.

### Lockups

Two lockups were compared on boards for space, vertical position, and symbol
size, on light, dark, and C44, from 200 to 20px high.

| Lockup     | Artwork                                           | Construction                                                                                                                                                                  |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Horizontal | ![Horizontal lockup](../../lockup.svg)            | Symbol at 0.8523 of the wordmark: its outer corners sit on the ascender of the `b` (52) and the baseline (200), centered at 126 without optical drop. Space to the `s`: 52.5. |
| Stacked    | Dropped later; only the horizontal lockup remains | Symbol at 1.25 of the wordmark, 52.5 above the ascender. Its lower corner points at the center of the `b` stem, within 0.26 units of the middle of the word.                  |

In the horizontal lockup the gap measures 20.45, almost the letter stroke of 20.
The space of 52.5 is the outer radius of the `o`; 42 made the symbol a letter of
the word, 63 split symbol and word apart.

The stacked lockup first had a space of 63; a second review asked to compare it
at 1.25, and 52.5 held, so both lockups share one space. At 1.25 the disc
diameter is 200, 10 strokes, and the gap 30, 1.5 strokes.

### Clear Space and Minimum Sizes

Clear space is measured from the extents of each artwork, in its own units
(wordmark units for the wordmark and the lockups, with the stroke of 20). It is
always added outside the file, never part of it. Two rules cover everything:

Anything with the wordmark keeps the x-height, 100, free. That is larger than
every space inside a lockup, so a neighbor never reads as part of it. In running
layouts such as headers, the wordmark alone may come down to 52.5, never the
lockups. This was reversed later: the wordmark never stands alone, and the
lockup may come down to 52.5 in a row.

The symbol alone keeps 3 strokes, 60, free. In an app icon, the disc is half the
side.

The minimum height is the height of the extents, which is the height of the
file.

| Artwork           | Clear space        | Minimum height |
| ----------------- | ------------------ | -------------- |
| Symbol            | 60                 | 16px           |
| Wordmark          | 100, at least 52.5 | 20px           |
| Horizontal lockup | 100                | 20px           |
| Stacked lockup    | 100                | 64px           |

Below the minimum height of a lockup, the symbol stands alone.

### Production Files

The finished artwork is in [`artwork/`](../../): the symbol, the wordmark, and
both lockups, each as one filled path with no strokes, masks, transforms, or
IDs. The `s` of the wordmark is outlined from its stroke with cubic Bézier
curves, within 0.011 units of the exact offset. Its top terminal is cut along
the 23° line as geometry. The two ellipses of the `s` now meet exactly; the
exploration files were 0.01 apart. Each half of the symbol is drawn as two 90°
arcs. Every file is tight to its extents; clear space is never part of a file.

The files in `artwork/` follow the color scheme of the viewer and are meant for
documentation. For production, [`artwork/colorways/`](../../colorways/) has
every artwork with a fixed color: ink `#000000`, light `#EBEBEB`, white
`#FFFFFF`, and C44 `#CC4444`.

### Icons

[`artwork/icons/`](../../icons/) holds the icons, the SVG icons in symbol units:

| File                   | Use                              | Construction                                                                  |
| ---------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| `favicon.svg`          | Browser tabs                     | The symbol free-standing in C44 on a square artboard, no media query          |
| `favicon.ico`          | Fallback for browsers and tools  | Bitmaps of 16, 32, and 48px from `favicon.svg`; later 32 and 48px only        |
| `app-icon.svg`         | App and home-screen icon         | White symbol on a C44 rounded square, corner radius 22.4%, disc half the side |
| `app-icon-square.svg`  | Platforms that round the corners | The same as a full-bleed square                                               |
| `apple-touch-icon.png` | iOS home screen                  | `app-icon-square.svg` at 180px                                                |
| `profile.svg`          | Surfaces that crop round         | `#EBEBEB` on black, disc 0.45 of the side, never on C44                       |

At 16px the gap of the favicon is about 2px wide and stays open on light and
dark tab bars.
