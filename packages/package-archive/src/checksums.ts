import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';

import { formatSha256Sums, parseSha256Sums, Sha256SumsFormatError } from '@simbo/sha256sums';

import { ArchiveReadError, ChecksumsFormatError } from './package-archive-error.js';
import { assertDirectory, openRegularFile, WRITE_NO_FOLLOW } from './regular-file.js';

/**
 * The file name of the checksums file.
 */
export const CHECKSUMS_FILE = 'SHA256SUMS';

/**
 * A file name without directory and whitespace, ending with `.tgz`.
 */
const ARCHIVE_NAME = /^[^\s/\\]+\.tgz$/u;

/**
 * Computes the SHA-256 digest of an archive, which must be a regular file. A
 * symbolic link is not followed.
 *
 * @param path - The absolute path of the archive.
 * @returns The digest as lowercase hex.
 * @throws {ArchiveReadError} If the archive cannot be read or is no regular file.
 */
export async function hashFile(path: string): Promise<string> {
  const createError = (message: string, cause?: unknown): Error => new ArchiveReadError(message, path, cause);
  const unreadable = `Cannot read the archive ${path}.`;
  const handle = await openRegularFile(path, unreadable, createError);
  try {
    const hash = createHash('sha256');
    await pipeline(handle.createReadStream({ autoClose: false }), hash);
    return hash.digest('hex');
  } catch (error) {
    throw createError(unreadable, error);
  } finally {
    await handle.close();
  }
}

/**
 * Reads `SHA256SUMS` in a directory, in the format of `sha256sum`, which must
 * list exactly one archive in the same directory. The directory and
 * `SHA256SUMS` must not be symbolic links, and `SHA256SUMS` must be a regular
 * file.
 *
 * @param directory - The directory.
 * @returns The digest in lowercase and the file name of the archive.
 * @throws {ChecksumsFormatError} If the directory or the file cannot be read, is a symbolic link or of another type, or the file has another format.
 */
export async function readChecksums(directory: string): Promise<{ digest: string; file: string }> {
  const path = resolve(directory, CHECKSUMS_FILE);
  const createError = (message: string, cause?: unknown): Error => new ChecksumsFormatError(message, path, cause);
  const unreadable = `Cannot read ${path}.`;
  await assertDirectory(resolve(directory), unreadable, createError);
  const handle = await openRegularFile(path, unreadable, createError);
  let content: string;
  try {
    content = await handle.readFile('utf8');
  } catch (error) {
    throw createError(unreadable, error);
  } finally {
    await handle.close();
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
 * with the digest, two spaces and the file name. The directory, the archive
 * and an existing `SHA256SUMS` must not be symbolic links.
 *
 * @param directory - The directory that contains the archive; `SHA256SUMS` is written there.
 * @param archive - The file name of the archive in the directory, ending with `.tgz`.
 * @returns The SHA-256 digest of the archive, as lowercase hex.
 * @throws {TypeError} If `archive` is not a file name ending with `.tgz`.
 * @throws {ArchiveReadError} If the directory or the archive cannot be read, is a symbolic link or of another type.
 * @throws {Error} If `SHA256SUMS` cannot be written, also if it is a symbolic link; the error of `node:fs` is passed on.
 */
export async function writeChecksums(directory: string, archive: string): Promise<string> {
  if (!ARCHIVE_NAME.test(archive)) {
    throw new TypeError(`Invalid archive "${archive}": expected a file name without directory, ending with .tgz.`);
  }
  const path = resolve(directory, archive);
  await assertDirectory(
    resolve(directory),
    `Cannot read the archive ${path}.`,
    (message, cause) => new ArchiveReadError(message, path, cause),
  );
  const digest = await hashFile(path);
  await writeFile(resolve(directory, CHECKSUMS_FILE), formatSha256Sums([{ file: archive, digest }]), {
    flag: WRITE_NO_FOLLOW,
  });
  return digest;
}
