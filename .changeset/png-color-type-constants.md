---
'@simbo/png-utils': minor
---

Add named constants for the color types that `readHeader()` reads.

- `PNG_COLOR_TYPE` names the color types `grayscale`, `trueColor`,
  `indexedColor`, `grayscaleAlpha`, and `trueColorAlpha`.
- The type `PngColorType` is the union of their values.
