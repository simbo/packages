/**
 * The environment variables that tie Git to the repository of the caller, as
 * `git rev-parse --local-env-vars` lists them. Git sets some of them for
 * hooks, such as `GIT_DIR` and `GIT_INDEX_FILE`. Like Git when it switches to
 * a submodule, the list leaves out `GIT_CONFIG_PARAMETERS` and
 * `GIT_CONFIG_COUNT`, which hold the configuration given with `git -c`.
 */
export const REPOSITORY_ENV_VARIABLES = [
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_CONFIG',
  'GIT_OBJECT_DIRECTORY',
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_IMPLICIT_WORK_TREE',
  'GIT_GRAFT_FILE',
  'GIT_INDEX_FILE',
  'GIT_NO_REPLACE_OBJECTS',
  'GIT_REPLACE_REF_BASE',
  'GIT_PREFIX',
  'GIT_SHALLOW_FILE',
  'GIT_COMMON_DIR',
] as const;

/**
 * The environment for Git commands that removes the variables of
 * `REPOSITORY_ENV_VARIABLES`, so that Git finds the repository from its
 * working directory. Pass it to `@simbo/git-exec`, which merges it over
 * `process.env`; `process.env` itself stays unchanged.
 */
export const REPOSITORY_ENV: Readonly<Record<string, undefined>> = Object.freeze(
  Object.fromEntries(REPOSITORY_ENV_VARIABLES.map(name => [name, undefined])),
);
