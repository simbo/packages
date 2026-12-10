import { stringifyError } from '@simbo/stringify-error';
import pMap, { pMapSkip } from 'p-map';

import { getWorkspaceMetadata } from './get-workspace-metadata.js';
import type { WorkspaceMetadata } from './monorepo-utils.types.js';

/**
 * The default number of packages to read at the same time.
 */
export const CONCURRENCY = 10;

/**
 * The default number of packages to read at the same time in CI.
 */
export const CONCURRENCY_CI = 5;

/**
 * Reads the metadata of packages concurrently.
 *
 * All packages are read, and every one that fails is reported.
 *
 * @param rootDir - The absolute path of the root that the paths are relative to.
 * @param relativePaths - The package paths relative to the root, in the order of the result.
 * @param concurrency - The number of packages to read at the same time.
 * @param noun - The singular noun for a package in the error message.
 * @returns The metadata, in the order of the paths.
 * @throws {Error} If `concurrency` is invalid or a package cannot be read.
 */
export async function readMetadata(
  rootDir: string,
  relativePaths: string[],
  concurrency: number,
  noun: string,
): Promise<WorkspaceMetadata[]> {
  const errors: { index: number; path: string; error: unknown }[] = [];

  const metadata = await pMap(
    relativePaths,
    async (relativePath, index) => {
      try {
        return await getWorkspaceMetadata(relativePath, { workingDir: rootDir });
      } catch (error) {
        errors.push({ index, path: relativePath === '' ? '.' : relativePath, error });
        return pMapSkip;
      }
    },
    { concurrency },
  );

  if (errors.length > 0) {
    // Report the failures in the order of the packages, not in the order they finished.
    errors.sort((a, b) => a.index - b.index);
    throw new Error(
      `Failed to read ${noun}${errors.length > 1 ? 's' : ''}: ${errors
        .map(({ path, error }) => `${path} (${stringifyError(error)})`)
        .join(', ')}`,
    );
  }

  return metadata;
}
