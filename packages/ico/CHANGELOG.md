# @simbo/ico

## 1.0.1

### Patch Changes

- dc5f2af: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- ab8974c: Add package `@simbo/ico` to pack PNG images into ICO files and read
  ICO files.

  - `packIco()` packs PNG images of up to 256 × 256 pixels into an ICO file,
    reads size and bits per pixel from each PNG header, keeps the order, and
    rejects repeated sizes.
  - `readIco()` returns the frames of an ICO file with width, height, bits per
    pixel, format (`png` or `bmp`), and data, read from the images themselves.
  - Runs in Node.js and browsers on `Uint8Array`, without dependencies.
