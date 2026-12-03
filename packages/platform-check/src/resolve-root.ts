import { cwd } from 'node:process';

import { findUpPackage } from '@simbo/find-up-package';
import { findMonorepoRoot } from '@simbo/monorepo-utils';

import type { RepositoryRoot, ResolveRootOptions } from './platform-check.types.js';

/**
 * Resolves the root that the platform check runs from: the monorepo root if
 * there is one, else the nearest package at or above the working directory.
 *
 * @param options - The options.
 * @param options.workingDir - A directory inside the repository.
 * @returns The root, or `undefined` if there is no package.
 */
export async function resolveRoot({ workingDir = cwd() }: ResolveRootOptions = {}): Promise<
  RepositoryRoot | undefined
> {
  const monorepoRoot = await findMonorepoRoot({ workingDir });
  if (monorepoRoot !== undefined) return { path: monorepoRoot, monorepo: true };
  const packagePath = (await findUpPackage({ workingDir }))?.path;
  return packagePath === undefined ? undefined : { path: packagePath, monorepo: false };
}
