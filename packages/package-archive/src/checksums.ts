import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { formatSha256Sums, parseSha256Sums, sha256File, Sha256SumsFormatError } from '@simbo/sha256sums';

import { ArchiveReadError, ChecksumsFormatError } from './package-archive-error.js';

/**
 * The file name of the checksums file.
 */
export const CHECKSUMS_FILE = 'SHA256SUMS';

/**
 * A file name without directory and whitespace, ending with `.tgz`.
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
  try {
    return await sha256File(path);
  } catch (error) {
    throw new ArchiveReadError(`Cannot read the archive ${path}.`, path, error);
  }
}

/**
 * Reads `SHA256SUMS` in a directory, in the format of `sha256sum`, which must
 * list exactly one archive in the same directory.
 *
 * @param directory - The directory.
 * @returns The digest in lowercase and the file name of the archive.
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
  let entries;
  try {
    entries = parseSha256Sums(content);
  } catch (error) {
    if (!(error instanceof Sha256SumsFormatError)) throw error;
    throw new ChecksumsFormatError(`Invalid ${path}: ${error.message}`, path, error);
  }
  if (entries.length !== 1) {
    throw new ChecksumsFormatError(
      `Invalid ${path}: expected exactly one archive, found ${entries.length} entries.`,
      path,
    );
  }
  const [entry] = entries;
  if (!ARCHIVE_NAME.test(entry.file)) {
    throw new ChecksumsFormatError(
      `Invalid ${path}: expected an archive name without directory or whitespace, ending with .tgz, got ${JSON.stringify(entry.file)}.`,
      path,
    );
  }
  return entry;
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
  await writeFile(resolve(directory, CHECKSUMS_FILE), formatSha256Sums([{ file: archive, digest }]));
  return digest;
}
