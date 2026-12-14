# Package Archive

📦
[**`@simbo/package-archive`**](https://npmjs.com/package/@simbo/package-archive)

Verify that a package archive is the released package of a tag: its checksum,
its name and version, and its dependencies. Write the checksums file for an
archive, and find the workspace of a release in a monorepo.

Made for release workflows that pack a package once, attach the archive and its
`SHA256SUMS` to a release, and publish or deploy exactly these bytes later. It
has no GitHub specifics: downloading, publishing, and reporting are up to the
caller.

See
[@simbo/package-archive-cli](https://npmjs.com/package/@simbo/package-archive-cli)
for the corresponding CLI.

## Features

- Verifies the SHA-256 digest of an archive against a `SHA256SUMS` file with
  exactly one entry, as `sha256sum` writes it

- Reads only `package/package.json` from the archive, without extracting files
  to disk, and checks name and version

- Rejects archives that still contain `workspace:` ranges

- Writes `SHA256SUMS` for an archive

- Finds the workspace of a package name in a monorepo and checks its version

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and the `tar` executable on the `PATH`
to read the archive manifest.

## Installation

Install `@simbo/package-archive` from the npm registry:

```bash
npm i @simbo/package-archive
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_package-archive/).

### Pack and Write Checksums

```ts
import { getReleaseWorkspace, writeChecksums } from '@simbo/package-archive';
import { getPackageArchiveName } from '@simbo/package-json';

// after checking out the tag @scope/name/v1.2.3
const { dir, private: isPrivate } = await getReleaseWorkspace({
  name: '@scope/name',
  version: '1.2.3',
});

// pack the workspace in dir, for example with pnpm pack, into ./release
const digest = await writeChecksums(
  'release',
  getPackageArchiveName({ name: '@scope/name', version: '1.2.3' }),
);
```

`getReleaseWorkspace()` resolves the workspace of the package name in the
monorepo that contains `root` (default: the current working directory) and
checks that its `package.json` declares the version. It returns the directory
relative to `root`, the manifest, and whether it is private. A matching version
alone does not prove that the working tree belongs to the tag; check out the tag
first.

`writeChecksums()` writes `SHA256SUMS` next to the archive: one line with the
lowercase hex digest, two spaces, and the file name. It returns the digest. The
directory, the archive, and an existing `SHA256SUMS` must not be symbolic links.

### Verify

```ts
import { verifyArchive } from '@simbo/package-archive';
import { getPackageArchiveName } from '@simbo/package-json';
import { parseTag } from '@simbo/release-tag';

const { name, version } = parseTag('{name}/v{version}', '@scope/name/v1.2.3');

const {
  archive,
  digest,
  manifest,
  private: isPrivate,
} = await verifyArchive('downloads', {
  name,
  version,
  archive: getPackageArchiveName({ name, version }),
});
```

`verifyArchive()` checks, in this order:

1. the directory is no symbolic link, and `SHA256SUMS` in it is a regular file,
   not a symbolic link, and has exactly one entry `<digest>  <file>.tgz`, read
   with [`@simbo/sha256sums`](https://npmjs.com/package/@simbo/sha256sums): the
   digest in any case, text or binary mode (`*`), `\n` or `\r\n` line endings,
   empty lines ignored; the file name has no directory or whitespace. The
   archive name comes from there, and must equal `archive` if it is given;
2. the archive in the directory is a regular file, not a symbolic link, and its
   SHA-256 digest equals the listed one;
3. `package/package.json` in the archive has the expected `name` and `version`;
   build metadata of the expected version, such as `+sha.5`, is ignored, because
   `pnpm pack` drops it from the archive;
4. `dependencies`, `optionalDependencies`, `peerDependencies`, and
   `devDependencies` have no `workspace:` ranges.

It returns the absolute path of the archive, its digest, its manifest, and
whether it is private. Because symbolic links are rejected, that path is the
file that was verified, not a link to a file elsewhere. Only the last component
of the directory is checked; the archive is hashed from the file that was
checked, and `tar` opens it again by its path, so the directory must not be
writable by others while it is verified. A checksum detects changed bytes, not
an attacker who can replace both files.

### Errors

All errors extend `PackageArchiveError`:

| Error                    | When                                                                                                                      | Properties                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `ChecksumsFormatError`   | The directory or `SHA256SUMS` cannot be read or is a symbolic link, `SHA256SUMS` is no regular file or has another format | `path`                                           |
| `ChecksumMismatchError`  | The digest of the archive differs                                                                                         | `archive`, `expected`, `actual`                  |
| `IdentityMismatchError`  | The archive name, package name, or version differs, in the archive or workspace                                           | `subject`, `field`, `expected`, `actual`         |
| `WorkspaceRangeError`    | The archive manifest has a `workspace:` range                                                                             | `field`, `dependency`, `range`                   |
| `WorkspaceNotFoundError` | No monorepo is found, or no workspace has the package name                                                                | `packageName`, the search error as `cause`       |
| `ArchiveReadError`       | The archive cannot be read, is no regular file, or has no valid `package/package.json`                                    | `archive`, the original error as `cause`, if any |

`writeChecksums()` throws a `TypeError` if the archive is not a file name ending
with `.tgz`, an `ArchiveReadError` if the directory or the archive cannot be
read or is a symbolic link, and passes on the error of `node:fs` if `SHA256SUMS`
cannot be written, also if it is a symbolic link.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
