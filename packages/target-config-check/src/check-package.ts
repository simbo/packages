import { checkEslintConfig } from './eslint-rule.js';
import { readManifest } from './files.js';
import { getTarget } from './get-target.js';
import type { Problem } from './internal.types.js';
import { checkBrowserslist, checkSideEffects } from './manifest-rules.js';
import type { Finding, WorkspaceResult } from './target-config-check.types.js';
import { checkTsconfigs } from './tsconfig-rule.js';
import { checkVitestConfig } from './vitest-rule.js';

/**
 * Checks the configuration files of a package against its target.
 *
 * A public package without a target is a finding; a private one is skipped.
 * Configuration files that the package does not have are not checked.
 *
 * @param directory - The absolute path of the package directory.
 * @param workspace - The path of the package relative to the root, used in the result.
 * @returns The checked package and its findings; no findings mean that it matches its target.
 * @throws {TargetConfigFileError} If a file that the check needs is missing or cannot be parsed.
 */
export async function checkPackage(
  directory: string,
  workspace = '.',
): Promise<{ workspace: WorkspaceResult; findings: Finding[] }> {
  const manifest = await readManifest(directory);
  const name = typeof manifest.name === 'string' ? manifest.name : undefined;
  const target = getTarget(manifest);
  let problems: Problem[];
  if (target) {
    const [browserslist, ...configs] = await Promise.all([
      checkBrowserslist(manifest, directory),
      checkTsconfigs(directory, target),
      checkEslintConfig(directory, target, name),
      checkVitestConfig(directory, target),
    ]);
    problems = [...browserslist, ...checkSideEffects(manifest, target), ...configs.flat()];
  } else if (manifest.private === true) {
    return { workspace: { path: workspace, name, skipped: true }, findings: [] };
  } else {
    problems = [
      { file: 'package.json', rule: 'target', message: 'declares neither `engines.node` nor `browserslist`' },
    ];
  }
  return {
    workspace: { path: workspace, name, target, skipped: false },
    findings: problems.map(problem => ({ workspace, ...problem })),
  };
}
