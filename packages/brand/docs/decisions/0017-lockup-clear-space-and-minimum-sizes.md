# 0017: Lockup, Clear Space, and Minimum Sizes

- **Status:** accepted
- **Date:** 2026-11-16

## Context

Symbol ([0015](0015-symbol-a-disc-cut-and-shifted.md)) and wordmark
([0014](0014-wordmark-with-an-even-stroke.md)) need fixed arrangements, rules
for the space around them, and the smallest sizes at which they still work.
Variants were compared on boards on light, dark, and C44 grounds: lockups from
200 to 20px, the symbol down to 12px. A second review checked them. All values
are in wordmark units: x-height 100, stroke 20.

## Decision

**Lockup:** The symbol stands left of the word, side by side. It is scaled so
that its two outer corners sit on the ascender of the `b` (y = 52) and on the
baseline (y = 200). This scales the symbol by 0.8523. It is centered at 126
without optical drop. The space from the symbol to the `s` is 52.5, the outer
radius of the `o`. The gap of the symbol then measures 20.45, almost the letter
stroke of 20.

**One lockup:** There is only this lockup. The wordmark exists only within it:
there is no wordmark alone, no file of it, and no stacked lockup. Where the
lockup does not fit, the symbol stands alone.

**Clear space:** measured from the extents, never part of a file. The lockup
keeps the x-height, 100, free. In a row with logos or other graphic elements,
such as a logo bar or a menu, it may come down to 52.5. Such a row holds no
running text, and the lockup is never joined with set text into a name, a title,
or a sentence. The symbol alone keeps 3 strokes, 60, free.

**Minimum heights:** measured as the height of the file: symbol 16px, lockup
20px. Below 20px, the symbol stands alone.

For print, the starting values are 5mm for the symbol and 6mm for the lockup.
They are confirmed on a proof before a first print.

The artwork is in [`artwork/`](../../artwork/), tight to its extents, as filled
paths without strokes, masks, or transforms.
[`artwork/colorways/`](../../artwork/colorways/) holds the symbol and the lockup
in fixed colors for production.

## Alternatives

- Symbol at the scale of the wordmark: its corners overshoot ascender and
  baseline, and it dominates the word.

- An optical drop of 2 to 4, because the ink of the word sits low: the corners
  on the ascender and the baseline anchor the symbol better.

- Spaces of 42 or 63 in the lockup: 42 made the symbol a letter of the word, 63
  split symbol and word apart.

- A stacked lockup, the symbol scaled by 1.25 above the word: no format needed
  it, and below 64px it gave way to the lockup anyway.

- The wordmark alone, for logo bars and menus: a second sign of the name next to
  the lockup, with no use the lockup cannot serve.

- One clear space of 52.5 for the lockup: equal to the space inside, so a
  neighbor would read as part of the lockup.

## Consequences

Two clear spaces and two minimum heights, each following from the artwork. One
lockup means one sign of the name, with nothing to choose between. The minimum
heights hold at 1× rendering only because the files are tight to their extents;
adding margin inside a file breaks them. Fixed colorways and the documentation
files that follow the color scheme of the viewer are kept apart.
