import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { git } from '@simbo/git-exec';

import { resolveRef } from './resolve-ref.js';

/**
 * Runs a callback in a temporary detached Git worktree of a ref and removes
 * the worktree afterwards, also if the callback throws.
 *
 * Hooks of the repository do not run, so that a `post-checkout` hook cannot
 * change the files or fail the checkout.
 *
 * @param cwd - A directory inside the repository.
 * @param ref - The Git ref to check out.
 * @param callback - Receives the directory in the worktree that matches `cwd`
 * and a function that maps a path in the worktree to the same path in the
 * repository of `cwd`.
 * @returns The result of the callback.
 * @throws {Error} if the ref is unknown or the worktree cannot be created.
 */
export async function withRevision<T>(
  cwd: string,
  ref: string,
  callback: (revisionCwd: string, toOriginalPath: (path: string) => string) => Promise<T>,
): Promise<T> {
  const commit = await resolveRef(cwd, ref);
  const topLevel = resolve(await git(['rev-parse', '--show-toplevel'], { cwd }));
  const subDir = relative(topLevel, await realpath(cwd));

  const tempRoot = await realpath(tmpdir());
  const tempDir = await mkdtemp(join(tempRoot, 'changesets-utils-'));
  const hooksDir = join(tempDir, 'hooks');
  const worktreeDir = join(tempDir, 'worktree');
  try {
    await mkdir(hooksDir);
    await git(['-c', `core.hooksPath=${hooksDir}`, 'worktree', 'add', '--quiet', '--detach', worktreeDir, commit], {
      cwd,
    });
    return await callback(join(worktreeDir, subDir), path => join(topLevel, relative(worktreeDir, path)));
  } finally {
    await removeWorktree(cwd, worktreeDir);
    await rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Removes a temporary worktree from the repository without throwing, so that
 * an error of the callback is not replaced.
 *
 * @param cwd - A directory inside the repository.
 * @param worktreeDir - The worktree directory.
 */
async function removeWorktree(cwd: string, worktreeDir: string): Promise<void> {
  try {
    await git(['worktree', 'remove', '--force', worktreeDir], { cwd });
  } catch {
    // A failed `git worktree add` may leave a registration or nothing at all; pruning drops it with the directory.
    await rm(worktreeDir, { recursive: true, force: true });
    await git(['worktree', 'prune'], { cwd }).catch(() => '');
  }
}
