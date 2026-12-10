import { plural } from '@simbo/plural';
import { stringifyError } from '@simbo/stringify-error';
import pMap, { pMapSkip } from 'p-map';

/**
 * The default number of packages to read at the same time.
 */
export const CONCURRENCY = 10;

/**
 * The default number of packages to read at the same time in CI.
 */
export const CONCURRENCY_CI = 5;

/**
 * Reads packages concurrently.
 *
 * All packages are read, and every one that fails is reported.
 *
 * @param packages - The packages to read.
 * @param read - Reads one package.
 * @param label - The path of a package for the error message.
 * @param options - The concurrency and the singular noun for a package in the error message.
 * @param options.concurrency - The number of packages to read at the same time.
 * @param options.noun - The singular noun for a package in the error message.
 * @returns The results, in the order of the packages.
 * @throws {Error} If `concurrency` is invalid or a package cannot be read.
 */
export async function readAll<T, R>(
  packages: readonly T[],
  read: (item: T) => Promise<R>,
  label: (item: T) => string,
  options: { concurrency: number; noun: string },
): Promise<R[]> {
  const { concurrency, noun } = options;
  const errors: { index: number; path: string; error: unknown }[] = [];

  const results = await pMap(
    packages,
    async (item, index) => {
      try {
        return await read(item);
      } catch (error) {
        errors.push({ index, path: label(item), error });
        return pMapSkip;
      }
    },
    { concurrency },
  );

  if (errors.length > 0) {
    // Report the failures in the order of the packages, not in the order they finished.
    errors.sort((a, b) => a.index - b.index);
    throw new Error(
      `Failed to read ${plural(errors.length, noun, undefined, '%s')}: ${errors
        .map(({ path, error }) => `${path} (${stringifyError(error)})`)
        .join(', ')}`,
    );
  }

  return results;
}
