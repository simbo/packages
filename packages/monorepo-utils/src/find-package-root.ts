import { cwd } from 'node:process';

import { findUpPackage } from '@simbo/find-up-package';

import { findMonorepoRoot } from './find-monorepo-root.js';
import type { FindPackageRootOptions, PackageRoot } from './monorepo-utils.types.js';

/**
 * Finds the root that contains the working directory: the root of the monorepo
 * if there is one, else the nearest package at or above the working directory.
 *
 * @param options - Options for finding the package root.
 * @returns The root, or `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If a `package.json` or another configuration file at or above the working directory, or a workspace manifest, cannot be parsed.
 */
export async function findPackageRoot(options: FindPackageRootOptions = {}): Promise<PackageRoot | undefined> {
  const { workingDir = cwd() } = options;
  const monorepoRoot = await findMonorepoRoot({ workingDir });
  if (monorepoRoot !== undefined) return { path: monorepoRoot, monorepo: true };
  const packagePath = (await findUpPackage({ workingDir }))?.path;
  return packagePath === undefined ? undefined : { path: packagePath, monorepo: false };
}
