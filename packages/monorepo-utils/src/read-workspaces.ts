import { cwd, env } from 'node:process';

import { stringifyError } from '@simbo/stringify-error';
import pMap, { pMapSkip } from 'p-map';

import { getMonorepo } from './get-monorepo.js';
import { getWorkspaceMetadata } from './get-workspace-metadata.js';
import type { ReadWorkspacesOptions, WorkspaceMetadata } from './monorepo-utils.types.js';

const CONCURRENCY = 10;
const CONCURRENCY_CI = 5;

/**
 * Read the metadata of all workspaces of the monorepo, sorted by path.
 *
 * The workspaces are read concurrently with `p-map`. All workspaces are read,
 * and every one that fails is reported.
 *
 * @param options - Options for reading workspaces.
 * @returns - An array of workspace metadata.
 * @throws {Error} If no monorepo is found, `concurrency` is invalid, or a workspace cannot be read.
 */
export async function readWorkspaces(options: ReadWorkspacesOptions = {}): Promise<WorkspaceMetadata[]> {
  const { workingDir = cwd(), concurrency = env.CI ? CONCURRENCY_CI : CONCURRENCY } = options;

  const { rootDir, packages } = await getMonorepo(workingDir);

  const errors: { index: number; path: string; error: unknown }[] = [];

  const workspaces = await pMap(
    packages,
    async ({ relativeDir }, index) => {
      try {
        return await getWorkspaceMetadata(relativeDir, { workingDir: rootDir });
      } catch (error) {
        errors.push({ index, path: relativeDir, error });
        return pMapSkip;
      }
    },
    { concurrency },
  );

  if (errors.length > 0) {
    // Report the failures in the order of the workspaces, not in the order they finished.
    errors.sort((a, b) => a.index - b.index);
    throw new Error(
      `Failed to read workspace${errors.length > 1 ? 's' : ''}: ${errors
        .map(({ path, error }) => `${path} (${stringifyError(error)})`)
        .join(', ')}`,
    );
  }

  return workspaces;
}
