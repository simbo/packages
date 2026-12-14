import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';
import { GIT_REFS_REMOTES_PREFIX, parseRef } from '@simbo/git-refs';

import { toRepositoryError } from './git-failure.js';
import { GitRepositoryError } from './git-repository-error.js';
import type { RemoteBranch, RemoteBranchesOptions } from './git-repository.types.js';

/**
 * The name of the symbolic ref that points to the default branch of a remote.
 */
const REMOTE_HEAD = 'HEAD';

/**
 * Lists the remote-tracking branches of a Git repository, sorted by ref.
 *
 * Runs `git remote` and `git for-each-ref --format=%(refname) refs/remotes/[<remote>]`. The pattern always starts with
 * `refs/`, so that a remote name that starts with a dash is never read as an option. The symbolic `<remote>/HEAD` is
 * left out.
 *
 * Remote names may contain `/`, so a ref such as `refs/remotes/a/b/main` is split by the configured remotes: the
 * remote is the longest configured remote name that the name below `refs/remotes/` starts with, followed by `/`. Git
 * does not allow a remote name that is a prefix of another one, such as `a` next to `a/b`, so the split is
 * unambiguous. A ref of no configured remote, such as one that a custom refspec or `git update-ref` created, is split
 * after its first path segment.
 *
 * @param options - The directory of the repository and the remote whose branches to list.
 * @returns A promise that resolves to the remote-tracking branches.
 * @throws {GitRepositoryError} With the reason `missing-remote` if a remote is given that is not configured and has no
 * branches, or `no-repository` if the directory is missing or Git cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function listRemoteBranches(options: RemoteBranchesOptions = {}): Promise<RemoteBranch[]> {
  const { cwd: directory = cwd(), env, remote } = options;
  let remotes: string[];
  let refs: string[];
  try {
    const [remoteOutput, refOutput] = await Promise.all([
      git(['remote'], { cwd: directory, env }),
      git(['for-each-ref', '--format=%(refname)', `${GIT_REFS_REMOTES_PREFIX}${remote ?? ''}`], {
        cwd: directory,
        env,
      }),
    ]);
    remotes = toLines(remoteOutput).toSorted((a, b) => b.length - a.length);
    refs = toLines(refOutput);
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
  const branches = refs
    .map(ref => toRemoteBranch(ref, remotes))
    .filter(
      (branch): branch is RemoteBranch =>
        branch !== undefined && branch.name !== REMOTE_HEAD && (remote === undefined || branch.remote === remote),
    );
  if (remote !== undefined && branches.length === 0 && !remotes.includes(remote)) {
    throw new GitRepositoryError(`The Git remote "${remote}" does not exist.`, 'missing-remote', undefined);
  }
  return branches;
}

/**
 * Splits the output of Git into its non-empty lines.
 *
 * @param output - The output of Git.
 * @returns The lines.
 */
function toLines(output: string): string[] {
  return output.split('\n').filter(line => line !== '');
}

/**
 * Splits a remote-tracking ref into its remote and branch name.
 *
 * @param ref - The full ref, such as `refs/remotes/origin/main`.
 * @param remotes - The configured remotes, longest first.
 * @returns The remote-tracking branch, or `undefined` if the ref has no branch name below its remote.
 */
function toRemoteBranch(ref: string, remotes: readonly string[]): RemoteBranch | undefined {
  const parsed = parseRef(ref);
  if (parsed?.type !== 'remote') return undefined;
  const remote = remotes.find(candidate => parsed.name.startsWith(`${candidate}/`)) ?? parsed.name.split('/', 1)[0];
  const name = parsed.name.slice(remote.length + 1);
  return name === '' ? undefined : { remote, name, ref };
}
