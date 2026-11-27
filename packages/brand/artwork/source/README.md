# Sources of the Artwork

Every file in [`artwork/`](../) outside `source/` and `exploration/` is
generated from the sources in this folder. The scripts are TypeScript that
Node.js runs directly, with no dependencies at run time.

| File                               | Makes                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [`build.ts`](build.ts)             | Writes every SVG file of the artwork                                                                         |
| [`artwork.ts`](artwork.ts)         | Symbol, wordmark, lockup, colorways, icon SVGs, and the guide's figures                                      |
| [`symbol.ts`](symbol.ts)           | The construction of the symbol                                                                               |
| [`wordmark.ts`](wordmark.ts)       | The outlined wordmark                                                                                        |
| [`path.ts`](path.ts)               | Parsing, transforming, and formatting SVG paths                                                              |
| [`geometry.ts`](geometry.ts)       | Points, angles, and rounding                                                                                 |
| [`rasterize.html`](rasterize.html) | The bitmaps of the favicon, the Apple touch icon, the app icon, and the symbol in C44, rendered by a browser |
| [`bitmaps/`](bitmaps/)             | Those bitmaps as rendered, with the hashes of their SVG files                                                |
| [`icons.ts`](icons.ts)             | `favicon.ico`, `apple-touch-icon.png`, and the PNG versions of the app icon and the symbol from the bitmaps  |

Every module except `build.ts` has a test next to it (`*.test.ts`). The test of
the artwork checks that the build reproduces every SVG file in `artwork/`
exactly; the test of the icons does the same for the bitmaps.

The wordmark is read from
[`14-final-negative.svg`](../exploration/wordmark/14-final-negative.svg), the
version with the stroke of 20. Its `s` is outlined from the stroke with cubic
Bézier curves, within 0.011 units of the exact offset. All other geometry is
computed from the decisions. The colors come from the
[design tokens](../../docs/tokens.md).

## Build

```sh
pnpm run generate:artwork
```

This runs `node artwork/source/build.ts` and `node artwork/source/icons.ts`.

When the favicon, an app icon, or the symbol changes, render the bitmaps again
first: serve `artwork/` over HTTP, open `source/rasterize.html`, and save the
seven images and `sources.json` into `bitmaps/`. The test of the icons fails
while the hashes in `sources.json` do not match the SVG files.

Both scripts are deterministic; a run on unchanged sources reproduces every file
byte for byte.
