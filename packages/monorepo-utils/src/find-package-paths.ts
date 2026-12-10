import { relative } from 'node:path';
import { cwd } from 'node:process';

import { findUpPackage } from '@simbo/find-up-package';

import { assertWorkspaces, findMonorepo } from './get-monorepo.js';
import type { FindPackagePathsOptions, PackagePath, PackagePaths } from './monorepo-utils.types.js';

/**
 * Finds the packages of the repository that contains the working directory,
 * without reading them.
 *
 * In a monorepo, these are its workspaces, sorted by path, and with
 * `includeRoot` the root package in front of them. Outside of a monorepo, it is
 * the nearest package at or above the working directory, whatever
 * `includeRoot` says. The root is found as by `findPackageRoot()`.
 *
 * @param options - Options for finding the package paths.
 * @returns The root and its packages, or `undefined` if neither a monorepo nor a package contains the directory.
 * @throws {Error} If a monorepo has no workspaces, or a `package.json` or another configuration file at or above the working directory, or a workspace manifest, cannot be parsed.
 */
export async function findPackagePaths(options: FindPackagePathsOptions = {}): Promise<PackagePaths | undefined> {
  const { workingDir = cwd(), includeRoot = false } = options;

  const monorepo = await findMonorepo(workingDir);
  if (monorepo === undefined) {
    const path = (await findUpPackage({ workingDir }))?.path;
    return path === undefined
      ? undefined
      : { path, monorepo: false, packages: [{ relativePath: '', absolutePath: path, isRoot: true }] };
  }

  assertWorkspaces(monorepo);
  const { rootDir } = monorepo;
  const workspaces = monorepo.packages.map(({ dir }): PackagePath => ({
    relativePath: relative(rootDir, dir),
    absolutePath: dir,
    isRoot: dir === rootDir,
  }));
  const packages = includeRoot
    ? [{ relativePath: '', absolutePath: rootDir, isRoot: true }, ...workspaces.filter(({ isRoot }) => !isRoot)]
    : workspaces;
  return { path: rootDir, monorepo: true, packages };
}
