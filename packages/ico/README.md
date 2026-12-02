# ICO

📦 [**`@simbo/ico`**](https://npmjs.com/package/@simbo/ico)

Packs PNG images into ICO files, such as a `favicon.ico`, and reads the frames
of any ICO file, in Node.js and browsers.

## Features

- Pack PNG images into an ICO file, with size and bits per pixel read from each
  image.

- Read the frames of an ICO file with their size, bits per pixel, format (PNG or
  BMP), and data.

- Store the images unchanged, so the result is easy to inspect.

- Works on `Uint8Array`, without Node.js APIs or dependencies.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` or a browser supported by
[`@simbo/browserslist-config`](https://npmjs.com/package/@simbo/browserslist-config).

## Installation

Install `@simbo/ico` from the npm registry:

```bash
npm i [-D] @simbo/ico
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_ico/).

Both functions are synchronous and work on bytes in memory.

### Pack an ICO File

```ts
import { readFile, writeFile } from 'node:fs/promises';

import { packIco } from '@simbo/ico';

const pngs = await Promise.all(
  ['favicon-16.png', 'favicon-32.png', 'favicon-48.png'].map(file =>
    readFile(file),
  ),
);

await writeFile('favicon.ico', packIco(pngs));
```

`packIco()` reads width, height, and bits per pixel from the header of each PNG
and keeps the order of the images. Images may be up to 256 × 256 pixels and need
not be square; each size may appear once. The images are stored unchanged, so
strip their metadata first if needed, for example with
[`@simbo/png-utils`](https://npmjs.com/package/@simbo/png-utils).

The bits per pixel are the channels times the bit depth, such as 32 for 8-bit
RGBA and 24 for 8-bit RGB, or the bit depth for indexed color.

### Read an ICO File

```ts
import { readIco } from '@simbo/ico';

for (const { width, height, bitsPerPixel, format } of readIco(ico)) {
  console.log(`${width} × ${height}, ${bitsPerPixel} bits, ${format}`);
}
```

`readIco()` reads width, height, and bits per pixel from each image, not from
the directory of the file, which may be wrong. A PNG frame is a complete PNG
file; a BMP frame is a BMP without its file header. The frame data are views of
the file, not copies.

### Errors

`packIco()` throws an `Error` if there is no image, if an image is not a PNG or
is larger than 256 pixels, or if two images have the same size.

`readIco()` throws an `Error` if the file is not an ICO, is truncated, has no
frames, or has a frame that is neither PNG nor BMP. Cursor files (`.cur`) are
not supported.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
