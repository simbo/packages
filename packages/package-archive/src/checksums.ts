import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';

import { ArchiveReadError, ChecksumsFormatError } from './package-archive-error.js';

/**
 * The file name of the checksums file.
 */
export const CHECKSUMS_FILE = 'SHA256SUMS';

/**
 * A line of `SHA256SUMS` as `sha256sum` writes it in text mode, for one archive
 * in the same directory.
 */
const CHECKSUMS_LINE = /^(?<digest>[0-9a-f]{64}) {2}(?<file>[^\s/\\]+\.tgz)\n?$/u;

/**
 * A file name without directory, ending with `.tgz`.
 */
const ARCHIVE_NAME = /^[^\s/\\]+\.tgz$/u;

/**
 * Computes the SHA-256 digest of a file.
 *
 * @param path - The absolute path of the file.
 * @returns The digest as lowercase hex.
 * @throws {ArchiveReadError} If the file cannot be read.
 */
export async function hashFile(path: string): Promise<string> {
  const hash = createHash('sha256');
  try {
    await pipeline(createReadStream(path), hash);
  } catch (error) {
    throw new ArchiveReadError(`Cannot read the archive ${path}.`, path, error);
  }
  return hash.digest('hex');
}

/**
 * Reads `SHA256SUMS` in a directory, which must list exactly one archive.
 *
 * @param directory - The directory.
 * @returns The digest and the file name of the archive.
 * @throws {ChecksumsFormatError} If the file cannot be read or has another format.
 */
export async function readChecksums(directory: string): Promise<{ digest: string; file: string }> {
  const path = resolve(directory, CHECKSUMS_FILE);
  let content: string;
  try {
    content = await readFile(path, 'utf8');
  } catch (error) {
    throw new ChecksumsFormatError(`Cannot read ${path}.`, path, error);
  }
  const groups: Record<string, string | undefined> = { ...CHECKSUMS_LINE.exec(content)?.groups };
  const { digest, file } = groups;
  if (digest === undefined || file === undefined) {
    throw new ChecksumsFormatError(
      `Invalid ${path}: expected exactly one line "<SHA-256 digest>  <archive>.tgz".`,
      path,
    );
  }
  return { digest, file };
}

/**
 * Writes `SHA256SUMS` for an archive, in the format of `sha256sum`: one line
 * with the digest, two spaces and the file name.
 *
 * @param directory - The directory that contains the archive; `SHA256SUMS` is written there.
 * @param archive - The file name of the archive in the directory, ending with `.tgz`.
 * @returns The SHA-256 digest of the archive, as lowercase hex.
 * @throws {TypeError} If `archive` is not a file name ending with `.tgz`.
 * @throws {ArchiveReadError} If the archive cannot be read.
 */
export async function writeChecksums(directory: string, archive: string): Promise<string> {
  if (!ARCHIVE_NAME.test(archive)) {
    throw new TypeError(`Invalid archive "${archive}": expected a file name without directory, ending with .tgz.`);
  }
  const digest = await hashFile(resolve(directory, archive));
  await writeFile(resolve(directory, CHECKSUMS_FILE), `${digest}  ${archive}\n`);
  return digest;
}
