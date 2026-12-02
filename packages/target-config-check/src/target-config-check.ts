import { join, resolve } from 'node:path';

import { findUpPackage } from '@simbo/find-up-package';
import { findMonorepoRoot, getWorkspacePaths } from '@simbo/monorepo-utils';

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
  const monorepoRoot = await findMonorepoRoot({ workingDir });
  const root = monorepoRoot ?? (await findUpPackage({ workingDir }))?.path ?? workingDir;
  const paths = monorepoRoot === undefined ? [] : await getWorkspacePaths({ workingDir: root });
  // The workspace paths are sorted; the root comes first.
  const workspaces = ['.', ...paths.filter(path => path !== '.' && path !== '')];
  const results = await Promise.all(workspaces.map(async path => checkPackage(join(root, path), path)));
  return {
    root,
    workspaces: results.map(result => result.workspace),
    findings: results.flatMap(result => result.findings),
  };
}
