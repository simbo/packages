import { cwd, env } from 'node:process';

import { displayPath } from './display-path.js';
import { findPackagePaths } from './find-package-paths.js';
import { getWorkspaceMetadata } from './get-workspace-metadata.js';
import type {
  PackageInfo,
  ReadPackagesOptions,
  RepositoryPackages,
  RequireMonorepoOptions,
} from './monorepo-utils.types.js';
import { CONCURRENCY, CONCURRENCY_CI, readAll } from './read-all.js';

/**
 * Reads the metadata of the packages of the repository that contains the
 * working directory.
 *
 * The packages are the ones of `findPackagePaths()`, in the same order: in a
 * monorepo the workspaces from its configuration, and with `includeRoot` the
 * root package first; outside of a monorepo the nearest `package.json` at or
 * above the working directory. Directories are not scanned. The packages are
 * read concurrently with `p-map`; all packages are read, and every one that
 * fails is reported. With `requireMonorepo`, it rejects outside of a monorepo
 * before anything is read.
 *
 * @param options - Options for reading the packages.
 * @returns The root and the metadata of its packages, or `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If `requireMonorepo` is set and no monorepo contains the directory, a monorepo has no workspaces, a configuration file cannot be parsed, `concurrency` is invalid, or a package cannot be read.
 */
export async function readPackages(options: ReadPackagesOptions & RequireMonorepoOptions): Promise<RepositoryPackages>;
export async function readPackages(options?: ReadPackagesOptions): Promise<RepositoryPackages | undefined>;
export async function readPackages(options: ReadPackagesOptions = {}): Promise<RepositoryPackages | undefined> {
  const {
    workingDir = cwd(),
    includeRoot = false,
    requireMonorepo = false,
    concurrency = env.CI ? CONCURRENCY_CI : CONCURRENCY,
  } = options;

  const packagePaths = await findPackagePaths({ workingDir, includeRoot, requireMonorepo });
  if (packagePaths === undefined) return undefined;

  const { path, monorepo } = packagePaths;
  const packages = await readAll(
    packagePaths.packages,
    async ({ relativePath, isRoot }): Promise<PackageInfo> => ({
      ...(await getWorkspaceMetadata(relativePath, { workingDir: path })),
      isRoot,
    }),
    ({ relativePath }) => displayPath(relativePath),
    concurrency,
  );
  return { path, monorepo, packages };
}
