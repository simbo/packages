# Path Slashes

📦 [**`path-slashes`**](https://npmjs.com/package/path-slashes)

Add, remove, or check leading and trailing slashes in path strings, and join
path parts with single slashes between them.

## Features

- Check for leading and trailing slashes.

- Add or remove leading and trailing slashes.

- Join path parts and arrays of path parts without duplicate or empty segments.

- Collapse repeated slashes in paths and URLs.

- Runs in Node.js and in browsers.

- Fully typed API with TypeScript support.

- Zero dependencies.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` or a browser that is
[Baseline Widely Available](https://web.dev/baseline), as defined by
[`@simbo/browserslist-config`](https://github.com/simbo/packages/tree/main/packages/browserslist-config).

## Installation

Install `path-slashes` from the npm registry:

```bash
npm i [-D] path-slashes
```

## Usage

### Check for Slashes

```ts
import { hasLeadingSlash, hasTrailingSlash } from 'path-slashes';

hasLeadingSlash('/foo'); // -> true
hasLeadingSlash('foo'); // -> false

hasTrailingSlash('foo/'); // -> true
hasTrailingSlash('foo'); // -> false
```

### Add Slashes

The functions add a slash only where it is missing.

```ts
import { withLeadingSlash, withSlashes, withTrailingSlash } from 'path-slashes';

withLeadingSlash('foo'); // -> '/foo'
withTrailingSlash('foo'); // -> 'foo/'
withSlashes('foo'); // -> '/foo/'
withSlashes('/foo/'); // -> '/foo/'
```

### Remove Slashes

The functions remove all slashes on the respective side.

```ts
import {
  withoutLeadingSlash,
  withoutSlashes,
  withoutTrailingSlash,
} from 'path-slashes';

withoutLeadingSlash('/foo/'); // -> 'foo/'
withoutTrailingSlash('/foo/'); // -> '/foo'
withoutSlashes('/foo/'); // -> 'foo'
withoutSlashes('//foo//'); // -> 'foo'
```

### Join Path Parts

`slashJoin` joins strings and arrays of strings with one slash between each
part. Empty parts and parts that consist only of slashes add nothing. A leading
slash of the first part and a trailing slash of the last part are kept as one
slash each; slashes inside a part are kept.

```ts
import { slashJoin } from 'path-slashes';

slashJoin('foo', 'bar/', '/baz'); // -> 'foo/bar/baz'
slashJoin('/foo/', ['/bar/', 'baz/']); // -> '/foo/bar/baz/'
slashJoin('', 'foo', '/', 'bar'); // -> 'foo/bar'
slashJoin('https://example.com/', '/api'); // -> 'https://example.com/api'
slashJoin('//foo//'); // -> '/foo/'
slashJoin(); // -> ''
```

### Collapse Slashes

`collapseSlashes` reduces every sequence of slashes to one. The slashes after a
URL scheme, such as `https://` or `file:///`, are kept.

```ts
import { collapseSlashes } from 'path-slashes';

collapseSlashes('/foo//bar///baz/'); // -> '/foo/bar/baz/'
collapseSlashes('https://example.com//foo//bar'); // -> 'https://example.com/foo/bar'
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2021/)
