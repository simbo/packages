import { constants, type Stats } from 'node:fs';
import { lstat, open, type FileHandle } from 'node:fs/promises';

/**
 * Opens a file for reading without following a symbolic link in its last
 * component, and without blocking on a FIFO.
 */
const READ_NO_FOLLOW = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

/**
 * Writes a file, creating or truncating it, without following a symbolic link
 * in its last component.
 */
export const WRITE_NO_FOLLOW = constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW;

/**
 * Describes the type of a file, for an error message.
 *
 * @param stats - The result of `lstat` or `fstat`.
 * @returns A description such as `a symbolic link`.
 */
export function describeFileType(stats: Stats): string {
  if (stats.isFile()) return 'a regular file';
  if (stats.isSymbolicLink()) return 'a symbolic link';
  if (stats.isDirectory()) return 'a directory';
  if (stats.isFIFO()) return 'a FIFO';
  if (stats.isSocket()) return 'a socket';
  return 'a device';
}

/**
 * Throws if a directory is a symbolic link or no directory. Only the last
 * component of the path is checked.
 *
 * @param directory - The absolute path of the directory.
 * @param unreadable - The error message if the directory cannot be read.
 * @param createError - Creates the error from a message and a cause.
 * @throws {Error} The error of `createError`.
 */
export async function assertDirectory(
  directory: string,
  unreadable: string,
  createError: (message: string, cause?: unknown) => Error,
): Promise<void> {
  let stats: Stats;
  try {
    stats = await lstat(directory);
  } catch (error) {
    throw createError(unreadable, error);
  }
  if (!stats.isDirectory()) {
    throw createError(`${directory} is ${describeFileType(stats)}; expected a directory.`);
  }
}

/**
 * Opens a regular file for reading. A symbolic link is not followed, so the
 * handle refers to the file that was checked.
 *
 * @param path - The absolute path of the file.
 * @param unreadable - The error message if the file cannot be opened.
 * @param createError - Creates the error from a message and a cause.
 * @returns The handle, which the caller closes.
 * @throws {Error} The error of `createError`.
 */
export async function openRegularFile(
  path: string,
  unreadable: string,
  createError: (message: string, cause?: unknown) => Error,
): Promise<FileHandle> {
  let handle: FileHandle;
  try {
    handle = await open(path, READ_NO_FOLLOW);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ELOOP') {
      throw createError(`${path} is a symbolic link; expected a regular file.`, error);
    }
    throw createError(unreadable, error);
  }
  let stats: Stats;
  try {
    stats = await handle.stat();
  } catch (error) {
    await handle.close();
    throw createError(unreadable, error);
  }
  if (!stats.isFile()) {
    await handle.close();
    throw createError(`${path} is ${describeFileType(stats)}; expected a regular file.`);
  }
  return handle;
}
