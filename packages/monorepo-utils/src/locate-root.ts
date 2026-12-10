import type { Packages } from '@manypkg/get-packages';
import { findUpPackage } from '@simbo/find-up-package';

import { findMonorepo } from './get-monorepo.js';

/**
 * Finds the root that contains the working directory: the root of the monorepo
 * if there is one, else the nearest package at or above the working directory.
 *
 * @param workingDir - The directory to start the search from.
 * @returns The absolute path of the root and, for a monorepo root, the monorepo; `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If a `package.json` or another configuration file at or above the working directory, or a workspace manifest, cannot be parsed.
 */
export async function locateRoot(workingDir: string): Promise<{ path: string; monorepo?: Packages } | undefined> {
  const monorepo = await findMonorepo(workingDir);
  if (monorepo !== undefined) return { path: monorepo.rootDir, monorepo };
  const path = (await findUpPackage({ workingDir }))?.path;
  return path === undefined ? undefined : { path };
}
