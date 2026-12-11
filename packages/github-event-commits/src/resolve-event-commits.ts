import { cwd } from 'node:process';

import {
  countCommits,
  GitRepositoryError,
  isShallowRepository,
  listRemoteBranches,
  resolveCommit,
  toRevisionArguments,
  type CommitSelection,
} from '@simbo/git-repository';
import type { EventRange } from '@simbo/github-actions-utils';

import { EventCommitsError } from './event-commits-error.js';
import type {
  EventCommits,
  EventCommitsErrorReason,
  EventCommitsOptions,
  EventCommitsReason,
} from './github-event-commits.types.js';

/**
 * The prefix of a branch ref.
 */
const BRANCH_REF_PREFIX = 'refs/heads/';

/**
 * Resolves the commits a workflow event introduces in a Git repository.
 *
 * - With a base in the repository: the commits reachable from the head but not
 *   from the base (`range`).
 * - Without a base, such as for a new branch or tag, or for a push whose base a
 *   force push removed from a complete clone: the commits reachable from the
 *   head but not from any other remote-tracking branch (`unseen`). The pushed
 *   branch, on every remote, does not count as other branch. Without other
 *   remote-tracking branches: all commits reachable from the head (`history`).
 *
 * The result holds the selection with full SHAs, the arguments for Git commands
 * that walk the history, and the number of commits.
 *
 * @param range - The range of the event, as `getEventRange()` of
 * `@simbo/github-actions-utils` reads it.
 * @param options - The directory of the repository.
 * @returns A promise that resolves to the commits.
 * @throws {EventCommitsError} With the reason `missing-head` if the head commit
 * is not in the repository, or `missing-base` if the base commit is not, unless
 * the event is a push to a complete clone.
 * @throws {GitRepositoryError} With the reason `no-repository` if the directory
 * is missing or Git cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function resolveEventCommits(range: EventRange, options: EventCommitsOptions = {}): Promise<EventCommits> {
  const { cwd: directory = cwd() } = options;
  const shallow = await isShallowRepository({ cwd: directory });
  const head = await findCommit(range.head, directory);
  if (head instanceof GitRepositoryError) {
    throw missingCommit(range, 'missing-head', range.head, shallow, head);
  }
  if (range.base === undefined) {
    return resolveFallback(range, head, 'new-ref', directory);
  }
  const base = await findCommit(range.base, directory);
  if (base instanceof GitRepositoryError) {
    // A complete clone lacks the base of a push only if a force push removed it.
    if (shallow || range.event !== 'push') {
      throw missingCommit(range, 'missing-base', range.base, shallow, base);
    }
    return resolveFallback(range, head, 'force-push', directory);
  }
  const selection: CommitSelection = { include: [head], exclude: [base] };
  return {
    kind: 'range',
    reason: undefined,
    range,
    selection,
    revisionArguments: toRevisionArguments(selection, []),
    count: await countCommits({ cwd: directory, ...selection }),
  };
}

/**
 * Selects the commits of the head that no other remote-tracking branch
 * contains, or all commits of the head if there is no other one.
 *
 * @param range - The range of the event.
 * @param head - The full SHA of the head.
 * @param reason - Why the base cannot be used.
 * @param directory - The directory of the repository.
 * @returns A promise that resolves to the commits.
 */
async function resolveFallback(
  range: EventRange,
  head: string,
  reason: EventCommitsReason,
  directory: string,
): Promise<EventCommits> {
  const branch = range.ref?.startsWith(BRANCH_REF_PREFIX) ? range.ref.slice(BRANCH_REF_PREFIX.length) : undefined;
  const remoteBranches = await listRemoteBranches({ cwd: directory });
  const hasOtherBranches = remoteBranches.some(remoteBranch => remoteBranch.name !== branch);
  const selection: CommitSelection = hasOtherBranches
    ? { include: [head], excludeRemoteBranches: branch === undefined ? true : { except: [branch] } }
    : { include: [head] };
  return {
    kind: hasOtherBranches ? 'unseen' : 'history',
    reason,
    range,
    selection,
    revisionArguments: toRevisionArguments(selection, remoteBranches),
    count: await countCommits({ cwd: directory, ...selection }),
  };
}

/**
 * Resolves a commit of the event.
 *
 * @param sha - The SHA of the commit.
 * @param directory - The directory of the repository.
 * @returns A promise that resolves to the full SHA, or to the error of
 * `resolveCommit()` if the commit is not in the repository.
 * @throws {GitRepositoryError} if the repository cannot be opened.
 * @throws {GitError} if Git fails otherwise.
 */
async function findCommit(sha: string, directory: string): Promise<string | GitRepositoryError> {
  try {
    return await resolveCommit(sha, { cwd: directory });
  } catch (error) {
    if (error instanceof GitRepositoryError && (error.reason === 'unknown-ref' || error.reason === 'missing-history')) {
      return error;
    }
    throw error;
  }
}

/**
 * Creates the error for a commit of the event that is missing.
 *
 * @param range - The range of the event.
 * @param reason - Which commit is missing.
 * @param sha - The SHA of the commit.
 * @param shallow - Whether the repository is a shallow clone.
 * @param cause - The error of resolving the commit.
 * @returns The error.
 */
function missingCommit(
  range: EventRange,
  reason: EventCommitsErrorReason,
  sha: string,
  shallow: boolean,
  cause: GitRepositoryError,
): EventCommitsError {
  const role = reason === 'missing-head' ? 'head' : 'base';
  const hint = shallow
    ? ' The repository is a shallow clone; fetch the complete history, such as with "fetch-depth: 0".'
    : '';
  return new EventCommitsError(
    `The ${role} commit ${sha} of the ${range.event} event is not in the repository.${hint}`,
    reason,
    sha,
    shallow,
    cause,
  );
}
