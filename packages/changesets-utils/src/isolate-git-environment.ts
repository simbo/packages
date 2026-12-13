import { env } from 'node:process';

/**
 * The environment variables that tie Git to one repository, worktree, or
 * index. Git sets them for hooks, such as `GIT_INDEX_FILE` for `pre-commit`
 * and `GIT_DIR` in a linked worktree, and every Git command that inherits them
 * works on that repository instead of the one of its directory.
 */
const REPOSITORY_VARIABLES = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_PREFIX',
  'GIT_IMPLICIT_WORK_TREE',
] as const;

/**
 * The number of callers that currently need the variables removed.
 */
let holders = 0;

/**
 * The values removed by the first holder, restored by the last.
 */
let removed: Record<string, string> = {};

/**
 * Removes the variables that tie Git to one repository from `process.env`
 * until the returned function is called, so that every Git command in the
 * meantime, also those of other libraries, finds its repository from its
 * directory.
 *
 * Concurrent callers share the removal; the values come back when the last of
 * them releases it. Other code that runs Git in the same process meanwhile
 * does not see the variables either.
 *
 * @returns A function that releases the removal; calling it again does nothing.
 */
export function isolateGitEnvironment(): () => void {
  if (holders === 0) {
    removed = {};
    for (const name of REPOSITORY_VARIABLES) {
      const value = env[name];
      if (value === undefined) continue;
      removed[name] = value;
      Reflect.deleteProperty(env, name);
    }
  }
  holders++;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders--;
    if (holders === 0) Object.assign(env, removed);
  };
}
