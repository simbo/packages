import { GitError } from '@simbo/git-exec';
import { describe, expect, it } from 'vitest';

import { TemporaryWorktreeError } from './temporary-worktree-error.js';
import { toCheckoutError } from './to-checkout-error.js';

/**
 * The SHA of the commit to check out.
 */
const COMMIT = 'a'.repeat(40);

/**
 * Creates the error of a failed `git worktree add`.
 *
 * @param exitCode - The exit code, `undefined` if Git was terminated.
 * @param stderr - The standard error.
 * @param signal - The signal that terminated Git.
 * @returns The error.
 */
function gitError(exitCode: number | undefined, stderr: string, signal?: string): GitError {
  return new GitError('Command failed: git worktree add', {
    args: ['worktree', 'add'],
    exitCode,
    signal,
    stderr,
    cause: undefined,
  });
}

describe('toCheckoutError', () => {
  it('ends the message with the last line that Git reports', () => {
    const cause = gitError(128, 'Preparing worktree\n\nfatal: could not create leading directories\n\n');

    const error = toCheckoutError(cause, 'main', COMMIT);

    expect(error).toBeInstanceOf(TemporaryWorktreeError);
    expect(error).toMatchObject({
      name: 'TemporaryWorktreeError',
      message: 'Cannot create a temporary worktree of "main": fatal: could not create leading directories',
      reason: 'checkout-failed',
      commit: COMMIT,
      cause,
    });
  });

  it('ends the message with a period if Git reports nothing', () => {
    const error = toCheckoutError(gitError(1, ' \n'), 'main', COMMIT);

    expect(error).toMatchObject({
      message: 'Cannot create a temporary worktree of "main".',
      reason: 'checkout-failed',
    });
  });

  it('returns errors of Git that cannot run unchanged', () => {
    const terminated = gitError(undefined, '', 'SIGTERM');
    const other = new Error('spawn git ENOENT');

    expect(toCheckoutError(terminated, 'main', COMMIT)).toBe(terminated);
    expect(toCheckoutError(other, 'main', COMMIT)).toBe(other);
  });
});
