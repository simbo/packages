# @simbo/png-utils

## 1.1.0

### Minor Changes

- 264ff28: Add named constants for the color types that `readHeader()` reads.

  - `PNG_COLOR_TYPE` names the color types `grayscale`, `trueColor`,
    `indexedColor`, `grayscaleAlpha`, and `trueColorAlpha`.
  - The type `PngColorType` is the union of their values.

## 1.0.1

### Patch Changes

- dc5f2af: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- ec9697a: Add package `@simbo/png-utils` to read, write, and strip the chunks
  of PNG files.

  - `readChunks()` and `writeChunks()` read and write PNG chunks. Reading checks
    the signature, the length, the type, and the CRC of every chunk, stops at
    `IEND`, and ignores bytes after it.
  - `readHeader()` reads width, height, bit depth, color type, and interlacing
    from `IHDR` without reading the image data.
  - `stripMetadata()` keeps only `IHDR`, `PLTE`, `tRNS`, `IDAT`, and `IEND`,
    byte for byte, plus the chunk types in its `keep` option.
  - `colorProfile()` returns `sRGB`, the name of an ICC profile, or `undefined`.
  - Runs in Node.js and browsers on `Uint8Array`, without dependencies.
