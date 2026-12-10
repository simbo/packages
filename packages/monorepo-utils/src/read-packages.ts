import { cwd, env } from 'node:process';

import { findPackagePaths } from './find-package-paths.js';
import type { ReadPackagesOptions, RepositoryPackages } from './monorepo-utils.types.js';
import { CONCURRENCY, CONCURRENCY_CI, readMetadata } from './read-metadata.js';

/**
 * Reads the metadata of the packages of the repository that contains the
 * working directory.
 *
 * The packages are the ones of `findPackagePaths()`: in a monorepo its
 * workspaces, sorted by path, and with `includeRoot` the root package in front
 * of them; outside of a monorepo the nearest package. They are read
 * concurrently with `p-map`; all packages are read, and every one that fails is
 * reported.
 *
 * @param options - Options for reading the packages.
 * @returns The root and the metadata of its packages, or `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If a monorepo has no workspaces, a configuration file cannot be parsed, `concurrency` is invalid, or a package cannot be read.
 */
export async function readPackages(options: ReadPackagesOptions = {}): Promise<RepositoryPackages | undefined> {
  const { workingDir = cwd(), includeRoot = false, concurrency = env.CI ? CONCURRENCY_CI : CONCURRENCY } = options;

  const packagePaths = await findPackagePaths({ workingDir, includeRoot });
  if (packagePaths === undefined) return undefined;

  const { path, monorepo, packages } = packagePaths;
  const metadata = await readMetadata(
    path,
    packages.map(({ relativePath }) => relativePath),
    concurrency,
    'package',
  );
  return {
    path,
    monorepo,
    packages: metadata.map((workspace, index) => ({ ...workspace, isRoot: packages[index]?.isRoot ?? false })),
  };
}
