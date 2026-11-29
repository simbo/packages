# Path Slashes

📦 [**`path-slashes`**](https://npmjs.com/package/path-slashes)

Add, remove, or check leading and trailing slashes in path strings, and join
path parts with single slashes between them.

## Features

- Check for leading and trailing slashes.

- Add or remove leading and trailing slashes, one at a time.

- Join path parts and arrays of path parts without duplicate slashes.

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

The functions remove one slash on each side; repeated slashes are not collapsed.

```ts
import {
  withoutLeadingSlash,
  withoutSlashes,
  withoutTrailingSlash,
} from 'path-slashes';

withoutLeadingSlash('/foo/'); // -> 'foo/'
withoutTrailingSlash('/foo/'); // -> '/foo'
withoutSlashes('/foo/'); // -> 'foo'
withoutSlashes('//foo//'); // -> '/foo/'
```

### Join Path Parts

`slashJoin` joins strings and arrays of strings with one slash between each
part. It keeps the leading slash of the first part and the trailing slash of the
last part.

```ts
import { slashJoin } from 'path-slashes';

slashJoin('foo', 'bar/', '/baz'); // -> 'foo/bar/baz'
slashJoin('/foo/', ['/bar/', 'baz/']); // -> '/foo/bar/baz/'
slashJoin('/foo/'); // -> '/foo/'
slashJoin(); // -> ''
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2021/)
