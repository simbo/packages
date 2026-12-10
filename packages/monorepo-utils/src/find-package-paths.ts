import { relative } from 'node:path';
import { cwd } from 'node:process';

import { assertWorkspaces } from './get-monorepo.js';
import { locateRoot } from './locate-root.js';
import type {
  FindPackagePathsOptions,
  PackagePath,
  PackagePaths,
  RequireMonorepoOptions,
} from './monorepo-utils.types.js';

/**
 * Finds the packages of the repository that contains the working directory,
 * without reading them.
 *
 * The directories are not scanned for `package.json` files. In a monorepo,
 * found by `@manypkg/get-packages`, the packages are the workspaces from its
 * configuration, sorted by path; with `includeRoot`, the root package comes
 * first. Outside of a monorepo, the package is the nearest `package.json` at or
 * above the working directory, found by `@simbo/find-up-package`, whatever
 * `includeRoot` says. The root is the same as for `findPackageRoot()`. With
 * `requireMonorepo`, it rejects outside of a monorepo instead.
 *
 * @param options - Options for finding the package paths.
 * @returns The root and its packages, or `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If `requireMonorepo` is set and no monorepo contains the directory, a monorepo has no workspaces, or a `package.json` or another configuration file at or above the working directory, or a workspace manifest, cannot be parsed.
 */
export async function findPackagePaths(
  options: FindPackagePathsOptions & RequireMonorepoOptions,
): Promise<PackagePaths>;
export async function findPackagePaths(options?: FindPackagePathsOptions): Promise<PackagePaths | undefined>;
export async function findPackagePaths(options: FindPackagePathsOptions = {}): Promise<PackagePaths | undefined> {
  const { workingDir = cwd(), includeRoot = false, requireMonorepo = false } = options;

  const root = await locateRoot(workingDir);
  if (requireMonorepo && root?.monorepo === undefined) {
    throw new Error(`No monorepo found from ${workingDir}.`);
  }
  if (root === undefined) return undefined;

  const { path, monorepo } = root;
  const rootPackage: PackagePath = { relativePath: '', absolutePath: path, isRoot: true };
  if (monorepo === undefined) return { path, monorepo: false, packages: [rootPackage] };

  assertWorkspaces(monorepo);
  const workspaces = monorepo.packages.map(({ dir }): PackagePath => {
    const relativePath = relative(path, dir);
    return { relativePath, absolutePath: dir, isRoot: relativePath === '' };
  });
  const packages = includeRoot ? [rootPackage, ...workspaces.filter(({ isRoot }) => !isRoot)] : workspaces;
  return { path, monorepo: true, packages };
}
