# 0014: Wordmark with an Even Stroke

- **Status:** accepted
- **Date:** 2026-11-16

## Context

The wordmark `simbo` is constructed by hand from circles, ellipses, and straight
lines (see the
[wordmark exploration](../../artwork/exploration/wordmark/README.md)). The
typefaces from the [references](../references.md) were set aside because their
`b` and `m` thin where the bowl or the arch meets the stem.

An independent review asked for two things to be recorded. First, whether the
even stroke is a concept or an omission. Second, how the size of the `s` relates
to the rule that no letter becomes larger or smaller than the others
([references](../references.md#wordmark)).

## Decision

The wordmark has one stroke weight everywhere: a stroke of 20 units at an
x-height of 100, on every ground. There are no thinner horizontals and no
thinned junctions. Optical correction happens only through overshoot, size, and
spacing.

Round forms overshoot as usual: the `o` and the bowl of the `b` reach 3 above
the x-height and 2 below the baseline, the arches of the `m` 1.5 above. This is
not an exception to the rule on letter sizes.

The `s` is the one exception. With an even stroke, its three horizontals make it
the darkest letter, and at the height of the other letters it looks small and
compressed. It reaches 5 above the x-height and 2 below the baseline, and is
stretched horizontally by 1.3, so it needs as little extra height as possible.
Wider stretches of 1.4 and 1.5 made it a broad grotesque `s` outside the family
of circles. This record narrows the rule on letter sizes in the references for
the `s` only.

The terminals of the `s` keep the closed form of the `8`. The top terminal is
cut at 23° from the horizontal, and the bottom terminal ends 5° before the
horizontal, measured on the ellipse before its stretch. The upper aperture
measures 13.8 vertically, the lower 18.3.

The dot of the `i` follows from the other forms instead of the eye. It is a
quarter of the `o` across, 26.25. Its center lies on the golden section of the
space between the x-height and the ascender of the `b`, 48 / φ = 29.67 above the
x-height. It replaces a dot of 26.88 at 30.4, set by eye; the difference is
below what the eye can see.

## Alternatives

- A stroke of 21, with 20 in a negative version for light on dark grounds:
  compared side by side on dark grounds and C44. The difference did not justify
  two versions of every file.

- Thinner horizontals and thinned junctions, as in most typefaces: lighter and
  more even in color, but the thinning is exactly what made Jost and League
  Spartan unsuitable. It also weakens the constructed character.

- A lighter `s` with thinner horizontals only: keeps it at the height of the
  other letters, but breaks the even stroke in a single letter.

- The `s` at the height of the other letters: it reads as too small, and its
  counters close at small sizes.

- Terminals that end earlier, for apertures of at least 14: more open at small
  sizes, but the `s` loses the closed form of the `8`.

- A stroke of 23: a little stronger at large sizes, but too heavy for the mostly
  small use. The `s` was 64% black along its center line, with an upper aperture
  of 10.3 at its narrowest.

## Consequences

The shoulders of `m` and `b` gather some mass where the arch meets the stem;
this is accepted for the sake of the construction. The `s` stays the darkest
letter, about 56% black along its center line.

The even stroke suits stamping, embossing, and engraving.

The closed upper aperture holds from about 20px; below that, the symbol replaces
the lockup. One stroke weight on every ground means one drawing of the wordmark;
light shapes on dark grounds look slightly heavier, which the stroke of 20
already allows for.
