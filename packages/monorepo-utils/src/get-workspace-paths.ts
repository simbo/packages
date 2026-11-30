import { cwd } from 'node:process';

import { getMonorepo } from './get-monorepo.js';
import type { GetWorkspacePathsOptions } from './monorepo-utils.types.js';

/**
 * Get the paths of all workspaces of the monorepo, sorted by path.
 *
 * The monorepo and its workspaces are found with `@manypkg/get-packages`,
 * which supports npm, pnpm, Yarn, Bun, Lerna, and Rush.
 *
 * @param options - The options for getting workspace paths.
 * @returns An array of workspace paths.
 * @throws {Error} If no monorepo or no workspaces are found, or a manifest cannot be read.
 */
export async function getWorkspacePaths(options: GetWorkspacePathsOptions = {}): Promise<string[]> {
  const { workingDir = cwd(), absolutePaths = false } = options;

  const { packages } = await getMonorepo(workingDir);

  return packages.map(({ dir, relativeDir }) => (absolutePaths ? dir : relativeDir));
}
