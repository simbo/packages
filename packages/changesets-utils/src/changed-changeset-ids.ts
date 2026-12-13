import { git } from '@simbo/git-exec';

import type { GitEnv } from './internal.types.js';

/**
 * The paths of changesets in `.changeset/` and `.changeset/pre/` of the root.
 */
const CHANGESET_PATHS = [/^\.changeset\/[^/]+\.md$/, /^\.changeset\/pre\/[^/]+\.md$/];

/**
 * Returns the IDs of the changesets added or changed since a commit, as
 * `getChangedChangesetFilesSinceRef()` of `@changesets/git` does for `since`:
 * the files that `git diff` shows between the commit and the working tree,
 * without deleted ones.
 *
 * Unlike `@changesets/git`, only `.changeset/` of the root counts, not a
 * `.changeset/` directory elsewhere in the repository, and the Git command
 * takes an environment, so that it works in a temporary worktree also when
 * Git hooks set `GIT_INDEX_FILE`.
 *
 * @param rootDir - The root directory.
 * @param mergeBase - The commit to compare against.
 * @param env - The environment of the Git command, merged over `process.env`.
 * @returns The Changesets IDs.
 */
export async function changedChangesetIds(rootDir: string, mergeBase: string, env?: GitEnv): Promise<string[]> {
  const output = await git(['diff', '--name-only', '--diff-filter=d', '--relative', '-z', mergeBase], {
    cwd: rootDir,
    env,
  });
  return output
    .split('\0')
    .filter(file => CHANGESET_PATHS.some(pattern => pattern.test(file)))
    .map(file => file.slice('.changeset/'.length, -'.md'.length));
}
