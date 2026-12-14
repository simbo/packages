import { basename } from 'node:path';
import { cwd, env } from 'node:process';

import { readPackageJson } from '@simbo/package-json';

import { displayPath } from './display-path.js';
import { findPackagePaths } from './find-package-paths.js';
import type {
  PackageManifest,
  PackagePath,
  ReadPackagesOptions,
  RepositoryManifests,
  RequireMonorepoOptions,
} from './monorepo-utils.types.js';
import { CONCURRENCY, CONCURRENCY_CI, readAll } from './read-all.js';

/**
 * Reads the manifests of the packages of the repository that contains the
 * working directory.
 *
 * The packages are the ones of `findPackagePaths()`, in the same order, as for
 * `readPackages()`. Unlike `readPackages()`, only `package.json` is read, and
 * only `name` is required: a package needs no `version`, no `description`, and
 * no README. The packages are read concurrently with `p-map`; all packages are
 * read, and every one that fails is reported. With `requireMonorepo`, it rejects
 * outside of a monorepo before anything is read.
 *
 * @param options - Options for reading the manifests.
 * @returns The root and the manifests of its packages, or `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If `requireMonorepo` is set and no monorepo contains the directory, a monorepo has no workspaces, a configuration file cannot be parsed, `concurrency` is invalid, or a manifest cannot be read, has no name, or has a version that is not a string.
 */
export async function readPackageManifests(
  options: ReadPackagesOptions & RequireMonorepoOptions,
): Promise<RepositoryManifests>;
export async function readPackageManifests(options?: ReadPackagesOptions): Promise<RepositoryManifests | undefined>;
export async function readPackageManifests(
  options: ReadPackagesOptions = {},
): Promise<RepositoryManifests | undefined> {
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
    async pkg => readManifest(pkg),
    ({ relativePath }) => displayPath(relativePath),
    concurrency,
  );
  return { path, monorepo, packages };
}

/**
 * Reads and checks the manifest of one package.
 *
 * @param pkg - The path of the package.
 * @returns The manifest.
 * @throws {Error} If the manifest cannot be read, has no name, or has a version that is not a string.
 */
async function readManifest(pkg: PackagePath): Promise<PackageManifest> {
  const { relativePath, absolutePath, isRoot } = pkg;
  const packageJson = await readPackageJson(absolutePath);
  const { name, version } = packageJson;
  if (typeof name !== 'string' || name.trim() === '') {
    throw new Error(`Invalid package.json at ${displayPath(relativePath)}: name is required`);
  }
  if (version !== undefined && typeof version !== 'string') {
    throw new Error(`Invalid package.json at ${displayPath(relativePath)}: version must be a string`);
  }
  return {
    name,
    version,
    private: !!packageJson.private,
    relativePath,
    absolutePath,
    folderName: basename(absolutePath),
    isRoot,
    packageJson,
  };
}
