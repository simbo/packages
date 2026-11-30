import { readConfig } from '@changesets/config';
import { readPreState } from '@changesets/pre';
import type { Config, Packages, PreState } from '@changesets/types';
import { getPackages } from '@manypkg/get-packages';
import { stringifyError } from '@simbo/stringify-error';

import type { ChangesetProblem } from './changesets-utils.types.js';

/**
 * The workspace of a repository as Changesets sees it.
 */
export interface Workspace {
  /**
   * The packages and the root directory.
   */
  packages: Packages;

  /**
   * The configuration, or `undefined` if it is invalid.
   */
  config: Config | undefined;

  /**
   * The pre mode state, or `undefined` outside pre mode or if it is invalid.
   */
  preState: PreState | undefined;

  /**
   * The problems of the configuration and the pre mode state.
   */
  problems: ChangesetProblem[];
}

/**
 * Reads the packages, the configuration, and the pre mode state the way the
 * Changesets CLI does.
 *
 * @param cwd - A directory inside the repository.
 * @returns The workspace.
 * @throws {Error} if the packages cannot be read.
 */
export async function loadWorkspace(cwd: string): Promise<Workspace> {
  const packages = await getPackages(cwd);
  const problems: ChangesetProblem[] = [];

  let config: Config | undefined;
  try {
    const result = await readConfig(packages.rootDir, packages);
    config = result.config;
    problems.push(...(result.errors ?? []).map(message => ({ file: '.changeset/config.json', message })));
  } catch (error) {
    problems.push({ file: '.changeset/config.json', message: stringifyError(error) });
  }

  let preState: PreState | undefined;
  try {
    preState = await readPreState(packages.rootDir);
  } catch (error) {
    problems.push({ file: '.changeset/pre.json', message: stringifyError(error) });
  }

  return { packages, config, preState, problems };
}
