import { findPackageRoot } from '@simbo/monorepo-utils';

import type { RepositoryRoot, ResolveRootOptions } from './platform-check.types.js';

/**
 * Resolves the root that the platform check runs from: the monorepo root if
 * there is one, else the nearest package at or above the working directory.
 *
 * @param options - The options.
 * @returns The root, or `undefined` if there is no package.
 */
export async function resolveRoot(options: ResolveRootOptions = {}): Promise<RepositoryRoot | undefined> {
  return findPackageRoot(options);
}
