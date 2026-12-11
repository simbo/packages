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
so the file system can change between them; where that matters, call `lstat()`
once and use its result.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
