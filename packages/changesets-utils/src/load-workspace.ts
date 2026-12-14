import { readConfig } from '@changesets/config';
import type { Config, PreState } from '@changesets/types';
import { getPackages } from '@manypkg/get-packages';
import { stringifyError } from '@simbo/stringify-error';

import type { ChangesetProblem } from './changesets-utils.types.js';
import type { Workspace } from './internal.types.js';
import { readPreState } from './read-pre-state.js';

/**
 * Reads the packages, the configuration, and the pre mode state the way the
 * Changesets CLI does, without migrating a pre mode state of Changesets 2 on
 * disk.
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
  let earlierPreIds: string[] = [];
  try {
    const preMode = await readPreState(packages.rootDir);
    preState = preMode?.state;
    earlierPreIds = preMode?.earlierIds ?? [];
  } catch (error) {
    problems.push({ file: '.changeset/pre.json', message: stringifyError(error) });
  }

  return { packages, config, preState, earlierPreIds, problems };
}
