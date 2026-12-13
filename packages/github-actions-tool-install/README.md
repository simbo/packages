# GitHub Actions Tool Install

📦
[**`@simbo/github-actions-tool-install`**](https://npmjs.com/package/@simbo/github-actions-tool-install)

Download a pinned release of a command line tool in a GitHub Action, verify its
SHA-256 checksum, extract it and add it to the tool cache.

Built on `@actions/tool-cache`.

## Features

- `installTool()` downloads a release, verifies it against a pinned SHA-256
  checksum, extracts a `tar.gz` or `zip` archive or takes the binary as it is,
  adds it to the tool cache and returns the path of the executable binary

- The release is downloaded and verified on every call: on self-hosted runners
  the tool cache outlives a job, so its content is never trusted blindly

- A checksum mismatch throws a `ChecksumMismatchError` with the URL, the
  expected and the actual checksum, before anything is extracted or cached

- `selectPlatform()` picks the entry of a pinned table for the runner, keyed by
  `<platform>_<arch>`, and throws an `UnsupportedPlatformError` that lists the
  supported keys

- `sha256File()` computes the SHA-256 checksum of a file as a stream; it is
  re-exported from
  [`@simbo/sha256sums`](https://npmjs.com/package/@simbo/sha256sums), which also
  reads and writes `SHA256SUMS` files

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`. Meant for JavaScript actions, since it
uses the tool cache of the runner (`RUNNER_TOOL_CACHE`, `RUNNER_TEMP`).
Extracting archives needs `tar` or `unzip` on the runner, as provided by the
GitHub-hosted runners.

## Installation

Install `@simbo/github-actions-tool-install` from the npm registry:

```bash
npm i @simbo/github-actions-tool-install
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-actions-tool-install/).

Pin the version and the checksums of the release files, copied from the checksum
file of the release, in a table by `<platform>_<arch>` with the Node.js names
(`process.platform`, `process.arch`). The names that the tool uses in its file
names, such as `amd64` or `macOS`, go into the values:

```ts
import { dirname } from 'node:path';
import process from 'node:process';

import { addPath } from '@actions/core';
import {
  installTool,
  selectPlatform,
} from '@simbo/github-actions-tool-install';

const SYFT_VERSION = '1.38.0';

const SYFT_RELEASES: Readonly<
  Record<string, { asset: string; sha256: string }>
> = {
  linux_x64: {
    asset: `syft_${SYFT_VERSION}_linux_amd64.tar.gz`,
    sha256: '<sha256 of syft_1.38.0_linux_amd64.tar.gz>',
  },
  linux_arm64: {
    asset: `syft_${SYFT_VERSION}_linux_arm64.tar.gz`,
    sha256: '<sha256 of syft_1.38.0_linux_arm64.tar.gz>',
  },
};

const { value } = selectPlatform(SYFT_RELEASES, process.platform, process.arch);

const syft = await installTool({
  name: 'syft',
  version: SYFT_VERSION,
  url: `https://github.com/anchore/syft/releases/download/v${SYFT_VERSION}/${value.asset}`,
  sha256: value.sha256,
  archive: 'tar.gz',
});

addPath(dirname(syft));
```

### Options

| Option    | Description                                                                        | Default        |
| --------- | ---------------------------------------------------------------------------------- | -------------- |
| `name`    | The name of the tool in the tool cache.                                            | required       |
| `version` | The pinned version of the tool.                                                    | required       |
| `url`     | The URL of the release file.                                                       | required       |
| `sha256`  | The expected SHA-256 checksum, 64 hexadecimal characters in any case.              | required       |
| `archive` | The format of the release file: `'tar.gz'`, `'zip'` or `'none'` for a raw binary.  | required       |
| `binary`  | The path of the binary inside the archive, or its file name for `archive: 'none'`. | `name`         |
| `arch`    | The CPU architecture under which the tool is cached.                               | `process.arch` |

A raw binary (`archive: 'none'`) is cached under the name `binary`. The binary
is made executable in every case. `binary` must stay inside the archive: an
absolute path or a path with `..` is rejected.

The default `binary` is `name` without a file extension. On Windows runners,
pass the full file name, such as `binary: 'gitleaks.exe'`.

### Errors

- `ChecksumMismatchError`: the download does not match `sha256`; it has `url`,
  `expected` and `actual`, and `file` (the URL) as the `ChecksumMismatchError`
  of `@simbo/sha256sums`, which it extends. Nothing is extracted or cached.
- `UnsupportedPlatformError`: `selectPlatform()` found no entry; it has `key`
  and `supported`.
- `TypeError`: `sha256` is not a SHA-256 checksum, `archive` is not supported,
  `binary` is empty, absolute or leaves the archive with `..`, or `binary` is a
  path for `archive: 'none'`. Nothing is downloaded.
- Other errors: the download failed (`HTTPError` of `@actions/tool-cache`) or
  the archive does not contain the binary.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
