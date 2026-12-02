# PNG Utils

📦 [**`@simbo/png-utils`**](https://npmjs.com/package/@simbo/png-utils)

Reads and writes the chunks of PNG files, reads their header and color profile,
and strips their metadata, in Node.js and browsers.

## Features

- Read and write PNG chunks, with checks of the signature, the chunk lengths and
  types, and the CRC of every chunk.

- Read width, height, bit depth, color type, and interlacing without reading the
  image data, with named constants for the color types.

- Strip text, time, EXIF, color information, and any other metadata, keeping the
  image data byte for byte.

- Read the declared color profile: sRGB or the name of an ICC profile.

- Works on `Uint8Array`, without Node.js APIs or dependencies.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` or a browser supported by
[`@simbo/browserslist-config`](https://npmjs.com/package/@simbo/browserslist-config).

## Installation

Install `@simbo/png-utils` from the npm registry:

```bash
npm i [-D] @simbo/png-utils
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_png-utils/).

All functions are synchronous and work on the bytes of a PNG file in memory.

### Strip Metadata

`stripMetadata()` keeps only the chunks that carry the image: `IHDR`, `PLTE`,
`tRNS`, `IDAT`, and `IEND`, in their order and byte for byte. To keep more, such
as the color information, list the chunk types in `keep`:

```ts
import { readFile, writeFile } from 'node:fs/promises';

import { stripMetadata } from '@simbo/png-utils';

const png = await readFile('photo.png');

await writeFile('photo-clean.png', stripMetadata(png));
await writeFile(
  'photo-color.png',
  stripMetadata(png, { keep: ['iCCP', 'sRGB', 'gAMA', 'cHRM'] }),
);
```

Without color chunks, viewers show the image as sRGB. An animated PNG becomes
its still default image.

Bytes after `IEND` are not part of the image, and `stripMetadata()` removes them
as well. Some cropping tools left the rest of the original image there.

### Header and Color Profile

```ts
import { colorProfile, PNG_COLOR_TYPE, readHeader } from '@simbo/png-utils';

readHeader(png); // -> { width: 512, height: 512, bitDepth: 8, colorType: 6, interlace: 0 }
readHeader(png).colorType === PNG_COLOR_TYPE.trueColorAlpha; // -> true
colorProfile(png); // -> 'sRGB', 'Display P3', or undefined
```

`readHeader()` reads only the first chunk, which must be a valid `IHDR`.
`PNG_COLOR_TYPE` names the color types: `grayscale` (0), `trueColor` (2, RGB),
`indexedColor` (3), `grayscaleAlpha` (4), and `trueColorAlpha` (6, RGBA).
`colorProfile()` returns `sRGB` for an `sRGB` chunk and the profile name of an
`iCCP` chunk.

### Chunks

```ts
import { readChunks, writeChunks } from '@simbo/png-utils';

const chunks = readChunks(png); // -> [{ type: 'IHDR', data: Uint8Array }, ...]
const withoutText = writeChunks(chunks.filter(({ type }) => type !== 'tEXt'));
```

`readChunks()` returns the chunks up to and including `IEND`. Their data are
views of the file, not copies. `writeChunks()` adds the signature and computes
the length and CRC of every chunk.

### Errors

The functions throw an `Error` for a file that is not a PNG, that is truncated
or has no `IEND`, or that has a chunk with an invalid length, an invalid type,
or a wrong CRC. They never return a result from a corrupt file.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
