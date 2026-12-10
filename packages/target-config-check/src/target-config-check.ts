import { resolve } from 'node:path';

import { displayPath, findPackagePaths, type PackagePath } from '@simbo/monorepo-utils';

import { checkPackage } from './check-package.js';
import { validateOptions } from './options-schema.js';
import type { Options, TargetConfigCheckResult } from './target-config-check.types.js';

/**
 * Checks whether every package of a repository is configured for the
 * environment it targets.
 *
 * The target follows from each `package.json`: `engines.node` alone is
 * `node`, `browserslist` alone is `browser`, both are `universal`. In a
 * monorepo, the root and all workspaces are checked, private ones included;
 * otherwise the nearest package at or above the working directory. Only files in the
 * repository and the installed presets are read, so the result is the same
 * for the same files.
 *
 * @param options - The options of the check.
 * @returns The checked packages and the findings; no findings mean that every package matches its target.
 * @throws {ValidationError} If the options are invalid.
 * @throws {TargetConfigFileError} If a file that the check needs is missing or cannot be parsed.
 */
export async function targetConfigCheck(options: Options = {}): Promise<TargetConfigCheckResult> {
  const workingDir = resolve(validateOptions(options).workingDir);
  const packagePaths = await findPackagePaths({ workingDir, includeRoot: true });
  const root = packagePaths?.path ?? workingDir;
  // The root comes first, then the workspaces sorted by path.
  const packages: PackagePath[] = packagePaths?.packages ?? [{ relativePath: '', absolutePath: root, isRoot: true }];
  const results = await Promise.all(
    packages.map(async ({ relativePath, absolutePath }) => checkPackage(absolutePath, displayPath(relativePath))),
  );
  return {
    root,
    workspaces: results.map(result => result.workspace),
    findings: results.flatMap(result => result.findings),
  };
}
