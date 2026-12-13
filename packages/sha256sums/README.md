# SHA256SUMS

📦 [**`@simbo/sha256sums`**](https://npmjs.com/package/@simbo/sha256sums)

Read, write and check `SHA256SUMS` files in the format of GNU `sha256sum`, and
compute the SHA-256 digest of a file as a stream, for example to publish or
verify the checksums of release assets.

## Features

- Reads text-mode (`<digest>  <file>`) and binary-mode (`<digest> *<file>`)
  lines, with `\n` or `\r\n` line endings

- Optionally accepts only plain file names, so that a file from elsewhere cannot
  point outside its directory

- Normalizes digests to lowercase; rejects malformed lines and duplicate file
  names with the number of the line

- Writes deterministic text: text mode, sorted by file name, lowercase digests,
  a trailing newline

- Adds or replaces the entry of one file in an existing file, idempotently

- Hashes files as a stream with `node:crypto`

- `ChecksumMismatchError` with the file name and both digests

- No dependencies

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/sha256sums` from the npm registry:

```bash
npm i @simbo/sha256sums
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_sha256sums/).

### Verify Files

```ts
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  ChecksumMismatchError,
  parseSha256Sums,
  sha256File,
} from '@simbo/sha256sums';

const directory = 'downloads';
const entries = parseSha256Sums(
  await readFile(join(directory, 'SHA256SUMS'), 'utf8'),
  { plainFileNames: true },
);

for (const { file, digest } of entries) {
  const actual = await sha256File(join(directory, file));
  if (actual !== digest) {
    throw new ChecksumMismatchError({ file, expected: digest, actual });
  }
}
```

`plainFileNames` rejects names with a directory, such as `../../.ssh/id_rsa`.
Without it, a `SHA256SUMS` from a release or another untrusted source could make
the loop read files outside `directory`.

### Add a File

```ts
import { readFile, writeFile } from 'node:fs/promises';

import { sha256File, upsertSha256Sums } from '@simbo/sha256sums';

const current = await readFile('dist/SHA256SUMS', 'utf8').catch(
  (error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
    throw error;
  },
);
const digest = await sha256File('dist/app-1.2.3.tar.gz');

await writeFile(
  'dist/SHA256SUMS',
  upsertSha256Sums(current, { file: 'app-1.2.3.tar.gz', digest }),
);
```

## API

| Function                                       | Description                                                                         |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| `parseSha256Sums(content, { plainFileNames })` | Returns the entries (`file`, lowercase `digest`) in the order of the file           |
| `formatSha256Sums(entries)`                    | Writes the entries in text mode, sorted by file name, ending with a newline         |
| `upsertSha256Sums(content, entry)`             | Adds the entry, or replaces the entry of the same file name, and formats the result |
| `isPlainFileName(name)`                        | Whether a name is not empty, not `.` or `..`, and has no `/` or `\`                 |
| `sha256File(path)`                             | Computes the digest of a file as a stream, as 64 lowercase hexadecimal characters   |
| `new ChecksumMismatchError(details)`           | An error with `file`, `expected` and `actual`, both digests in lowercase            |

### Format

`parseSha256Sums()` reads the format that `sha256sum` writes:

- Every non-empty line is the digest (64 hexadecimal characters in any case),
  one space, the mode marker (a space for text mode, `*` for binary mode) and
  the file name. The mode is not kept; both modes give the same digest.
- The file name is everything after the marker, including leading and trailing
  spaces and slashes. It is not resolved as a path. With the option
  `plainFileNames`, every name must pass `isPlainFileName()`.
- Lines end with `\n` or `\r\n`. Empty lines, a missing or present trailing
  newline and a byte order mark at the start are ignored. Line numbers count
  every line, including empty ones.
- Leading whitespace before the digest is rejected; `sha256sum` never writes it.
- Not supported: escaped names (lines that start with `\`, which `sha256sum`
  writes for names with a backslash or a line break), names with a backslash or
  a carriage return, the BSD format (`SHA256 (file) = digest`), and lines that
  end with `\r` alone.

`formatSha256Sums()` writes one line `<digest>  <file>` per entry and sorts the
lines by the UTF-8 bytes of the file names, as `LC_ALL=C sort` does. The same
entries in any order give the same text, and `sha256sum --check` reads it. No
entries give an empty string.

`upsertSha256Sums()` parses the content, replaces or adds the entry and formats
all entries again, so running it again with the same entry does not change the
text. It rewrites every line, not only its own: binary markers are dropped,
digests are lowercased and the lines are sorted. Content that
`parseSha256Sums()` cannot read throws; fix or delete the file first.

### Errors

- `parseSha256Sums()` and `upsertSha256Sums()` throw a `Sha256SumsFormatError`
  for a malformed line, a file name that an earlier line lists already, or, with
  `plainFileNames`, a file name with a directory. Its `line` property is the
  line number, starting at 1, and the message names it. Add the path of the file
  when you report it.
- `formatSha256Sums()` and `upsertSha256Sums()` throw a `TypeError` for an empty
  file name, a file name with a line break, a backslash or a lone surrogate, a
  file name that is listed twice, or a digest that is not 64 hexadecimal
  characters. Messages quote file names as JSON strings.
- `sha256File()` passes on the error of `node:fs`, such as `ENOENT`.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
