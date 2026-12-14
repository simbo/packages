import type { Stats } from 'node:fs';
import { lstat } from 'node:fs/promises';
import { resolve } from 'node:path';

import { execFile } from '@simbo/exec-file';
import type { PackageJson } from 'type-fest';

import { describeNonRegularFile, hashFile, readChecksums } from './checksums.js';
import {
  ArchiveReadError,
  ChecksumMismatchError,
  IdentityMismatchError,
  WorkspaceRangeError,
} from './package-archive-error.js';
import type { DependencyField, ExpectedArchive, VerifiedArchive } from './package-archive.types.js';

const DEPENDENCY_FIELDS: readonly DependencyField[] = [
  'dependencies',
  'optionalDependencies',
  'peerDependencies',
  'devDependencies',
];

/**
 * Verifies a package archive of a release.
 *
 * `SHA256SUMS` in the directory must list exactly one archive; the archive
 * name comes from there. The SHA-256 digest of the archive must match, the
 * `package.json` in the archive must have the expected name and version
 * without build metadata, as `pnpm pack` writes it, and
 * its dependencies must have no `workspace:` ranges. Only
 * `package/package.json` is read from the archive, with the `tar` executable;
 * nothing is extracted to disk.
 *
 * `SHA256SUMS` and the archive must be regular files in the directory;
 * symbolic links are not followed, so that the returned path is the file that
 * was verified.
 *
 * A checksum detects changed bytes, not an attacker who replaces both files.
 *
 * @param directory - The directory with the archive and `SHA256SUMS`.
 * @param expected - The expected name, version and, optionally, archive name.
 * @returns The archive path, its digest, its manifest and whether it is private.
 * @throws {ChecksumsFormatError} If `SHA256SUMS` cannot be read, is no regular file, or is malformed.
 * @throws {IdentityMismatchError} If the archive name, the package name or the version differs.
 * @throws {ArchiveReadError} If the archive is no regular file, or it or its manifest cannot be read.
 * @throws {ChecksumMismatchError} If the digest differs.
 * @throws {WorkspaceRangeError} If the manifest has a `workspace:` range.
 */
export async function verifyArchive(directory: string, expected: ExpectedArchive): Promise<VerifiedArchive> {
  const checksums = await readChecksums(directory);
  if (expected.archive !== undefined && checksums.file !== expected.archive) {
    throw new IdentityMismatchError('archive', 'archive', expected.archive, checksums.file);
  }
  const archive = resolve(directory, checksums.file);
  await assertRegularArchive(archive);
  const digest = await hashFile(archive);
  if (digest !== checksums.digest) throw new ChecksumMismatchError(archive, checksums.digest, digest);

  const manifest = await readArchiveManifest(archive);
  // pnpm pack drops build metadata from the version in the archive.
  const identity = { name: expected.name, version: expected.version.replace(/\+.*$/su, '') };
  for (const field of ['name', 'version'] as const) {
    if (manifest[field] !== identity[field]) {
      throw new IdentityMismatchError('archive', field, identity[field], manifest[field]);
    }
  }
  assertNoWorkspaceRanges(manifest);
  return { archive, digest, manifest, private: manifest.private === true };
}

/**
 * Throws if an archive is no regular file, without following symbolic links.
 *
 * @param archive - The absolute path of the archive.
 * @throws {ArchiveReadError} If the archive cannot be read or is no regular file.
 */
async function assertRegularArchive(archive: string): Promise<void> {
  let stats: Stats;
  try {
    stats = await lstat(archive);
  } catch (error) {
    throw new ArchiveReadError(`Cannot read the archive ${archive}.`, archive, error);
  }
  if (!stats.isFile()) {
    throw new ArchiveReadError(`${archive} is ${describeNonRegularFile(stats)}; expected a regular file.`, archive);
  }
}

/**
 * Reads `package/package.json` from an archive with `tar`.
 *
 * @param archive - The absolute path of the archive.
 * @returns The manifest.
 * @throws {ArchiveReadError} If `tar` fails or the manifest is not a JSON object.
 */
async function readArchiveManifest(archive: string): Promise<PackageJson> {
  let stdout: string;
  try {
    ({ stdout } = await execFile('tar', ['-xOf', archive, 'package/package.json']));
  } catch (error) {
    throw new ArchiveReadError(`Cannot read package/package.json from ${archive}.`, archive, error);
  }
  let manifest: unknown;
  try {
    manifest = JSON.parse(stdout);
  } catch (error) {
    throw new ArchiveReadError(`Invalid package/package.json in ${archive}.`, archive, error);
  }
  if (!isRecord(manifest)) {
    throw new ArchiveReadError(`Invalid package/package.json in ${archive}: expected a JSON object.`, archive);
  }
  return manifest as PackageJson;
}

/**
 * Throws if a manifest has a `workspace:` range in a dependency field.
 *
 * @param manifest - The manifest.
 * @throws {WorkspaceRangeError} For the first `workspace:` range.
 */
function assertNoWorkspaceRanges(manifest: PackageJson): void {
  for (const field of DEPENDENCY_FIELDS) {
    const dependencies: unknown = manifest[field];
    if (!isRecord(dependencies)) continue;
    for (const [dependency, range] of Object.entries(dependencies)) {
      if (typeof range === 'string' && range.startsWith('workspace:')) {
        throw new WorkspaceRangeError(field, dependency, range);
      }
    }
  }
}

/**
 * Checks whether a value is a plain object.
 *
 * @param value - The value.
 * @returns Whether the value is an object other than an array or `null`.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
