import { cwd, env } from 'node:process';

import { getMonorepo } from './get-monorepo.js';
import { getWorkspaceMetadata } from './get-workspace-metadata.js';
import type { ReadWorkspacesOptions, WorkspaceMetadata } from './monorepo-utils.types.js';
import { CONCURRENCY, CONCURRENCY_CI, readAll } from './read-all.js';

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

  return readAll(
    packages,
    async ({ relativeDir }) => getWorkspaceMetadata(relativeDir, { workingDir: rootDir }),
    ({ relativeDir }) => relativeDir,
    { concurrency, noun: 'workspace' },
  );
}
