import { git } from '@simbo/git-exec';

/**
 * The variables of `git rev-parse --local-env-vars` that hold the
 * configuration of `git -c`. Like Git when it switches to a submodule, they
 * are kept.
 */
const CONFIG_ENV_VARIABLES = new Set(['GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT']);

/**
 * The environment of `getRepositoryEnv()`, loaded once per process.
 */
let repositoryEnv: Promise<Readonly<Record<string, undefined>>> | undefined;

/**
 * Returns the environment for Git commands that removes the variables that tie
 * Git to the repository of the caller, so that Git finds the repository from
 * its working directory. Git sets some of them for hooks, such as `GIT_DIR`
 * and `GIT_INDEX_FILE`.
 *
 * The variables are those that `git rev-parse --local-env-vars` of the
 * installed Git lists, except the configuration of `git -c`. Pass the result
 * to `@simbo/git-exec`, which merges it over `process.env`; `process.env`
 * itself stays unchanged.
 *
 * @returns A promise that resolves to the variables, each set to `undefined`.
 * @throws {GitError} if Git cannot be started or fails; the next call tries again.
 */
export async function getRepositoryEnv(): Promise<Readonly<Record<string, undefined>>> {
  repositoryEnv ??= loadRepositoryEnv().catch((error: unknown) => {
    repositoryEnv = undefined;
    throw error;
  });
  return repositoryEnv;
}

/**
 * Asks Git for the variables that tie it to a repository.
 *
 * @returns A promise that resolves to the variables, each set to `undefined`.
 */
async function loadRepositoryEnv(): Promise<Readonly<Record<string, undefined>>> {
  const output = await git(['rev-parse', '--local-env-vars']);
  const names = output.split('\n').filter(name => name !== '' && !CONFIG_ENV_VARIABLES.has(name));
  return Object.freeze(Object.fromEntries(names.map(name => [name, undefined])));
}
