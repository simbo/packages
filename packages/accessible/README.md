# Accessible

📦 [**`@simbo/accessible`**](https://npmjs.com/package/@simbo/accessible)

A lightweight utility library that provides reliable checks for file system
accessibility.

It helps you determine whether files or directories are **existing**,
**readable**, **writable**, or **executable** — with a simple, async-first API.

## Features

- Check if a **file** or **directory** exists

- Verify if a path is **readable**, **writable**, or **executable**

- Detect **symbolic links**, which all other checks follow

- Get the **type** of a path with a single `lstat`, or of an opened file handle
  from its stats

- Minimal and dependency-free

- Fully typed TypeScript API

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/accessible` from the npm registry:

```bash
npm i [-D] @simbo/accessible
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_accessible/).

Use the provided functions in your code:

```ts
import { isReadableFile, isWritableDirectory } from '@simbo/accessible';

if (await isReadableFile('path/to/file')) {
  console.log('File is readable');
}

if (await isWritableDirectory('path/to/directory')) {
  console.log('Directory is writable');
}
```

All checks follow symbolic links: `isFile()` is `true` for a link to a file. To
reject or skip links, check them first with `isSymbolicLink()`, which does not
follow them:

```ts
import { isFile, isSymbolicLink } from '@simbo/accessible';

if (await isSymbolicLink(path)) {
  throw new Error(`Symbolic links are not supported: ${path}`);
}
if (await isFile(path)) {
  // a file, and the path itself is not a link
}
```

`isSymbolicLink()` checks only the last component of the path: links in parent
directories are followed, and a trailing slash resolves the link. To keep a path
inside a directory, compare real paths as well. The checks are separate calls,
so the file system can change between them.

To learn what a path is with a single `lstat` instead of several checks, use
`getPathType()`. It does not follow the last path component, like
`isSymbolicLink()`, and returns `'file'`, `'directory'`, `'symlink'`, `'fifo'`,
`'socket'`, `'block-device'`, `'character-device'`, or `'unknown'` for a type
that Node.js cannot name:

```ts
import { getPathType } from '@simbo/accessible';

switch (await getPathType(path)) {
  case 'file': {
    // a regular file, and the path itself is not a link
    break;
  }
  case undefined: {
    // the path does not exist
    break;
  }
  default: {
    throw new Error(`Not a regular file: ${path}`);
  }
}
```

Unlike the other checks, `getPathType()` does not hide errors: it returns
`undefined` only for a missing path (`ENOENT`, `ENOTDIR`) and rethrows every
other error, such as `EACCES`. A trailing slash after a file is a missing path,
like `test -e file/`. The path can still change between `getPathType()` and a
later `stat()` or `open()`; where that matters, check the opened file handle.

To check an opened file handle, map its stats to the same values with
`getStatsType()`. Open the path with `O_NOFOLLOW`, so that a symbolic link fails
instead of being followed, and check what was actually opened:

```ts
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

import { getStatsType } from '@simbo/accessible';

const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
if (getStatsType(await handle.stat()) !== 'file') {
  await handle.close();
  throw new Error(`Not a regular file: ${path}`);
}
```

`getStatsType()` accepts any `fs.Stats` or `fs.BigIntStats`. It returns
`'symlink'` only for `lstat` results, because `stat` and `fstat` describe the
target of a link.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
