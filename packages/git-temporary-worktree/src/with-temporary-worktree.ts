import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { cwd as processCwd } from 'node:process';

import { git } from '@simbo/git-exec';
import { resolveCommit } from '@simbo/git-repository';

import type { TemporaryWorktree, TemporaryWorktreeOptions } from './git-temporary-worktree.types.js';
import { TemporaryWorktreeError } from './temporary-worktree-error.js';

/**
 * The configuration that keeps the Git LFS filter from running, so that the
 * checkout needs no network access and LFS files stay pointer files.
 */
const LFS_CONFIG = ['filter.lfs.smudge=', 'filter.lfs.process=', 'filter.lfs.required=false'];

/**
 * Runs a callback against a temporary detached Git worktree of a ref and
 * removes the worktree afterwards, also if the callback throws.
 *
 * The ref is resolved to a commit with `resolveCommit()` of
 * `@simbo/git-repository` first. The checkout runs no hooks of the repository,
 * such as `post-checkout`, and no Git LFS filter, so it needs no network
 * access; LFS files stay pointer files.
 *
 * The worktree is registered in the repository while the callback runs. It is
 * removed with `git worktree remove --force` afterwards; if that fails, the
 * stale registration is dropped by the next `git worktree prune` or `git gc`.
 *
 * @param ref - The ref to check out, such as a branch, a tag, `HEAD~1` or a SHA.
 * @param callback - Receives the temporary worktree; its result is returned.
 * @param options - The directory in the repository.
 * @returns A promise that resolves to the result of the callback.
 * @throws {GitRepositoryError} of `@simbo/git-repository` with the reason `unknown-ref` if the ref does not resolve to
 * a commit, `missing-history` if the ref is missing in a shallow clone, or `no-repository` if Git cannot open a
 * repository from `cwd`.
 * @throws {TemporaryWorktreeError} if Git cannot create the worktree.
 * @throws {GitError} of `@simbo/git-exec` if Git cannot be started or is terminated.
 * @throws {unknown} The error of the callback, unchanged.
 */
export async function withTemporaryWorktree<T>(
  ref: string,
  callback: (worktree: TemporaryWorktree) => Promise<T>,
  options: TemporaryWorktreeOptions = {},
): Promise<T> {
  const { cwd = processCwd() } = options;
  const commit = await resolveCommit(ref, { cwd });
  // Resolved from `cwd` as given, so that mapped paths keep its symbolic links.
  const topLevel = resolve(cwd, await git(['rev-parse', '--show-cdup'], { cwd }));
  const subDir = relative(topLevel, resolve(cwd));

  const tempRoot = await realpath(tmpdir());
  const tempDir = await mkdtemp(join(tempRoot, 'git-temporary-worktree-'));
  const hooksDir = join(tempDir, 'hooks');
  const root = join(tempDir, 'worktree');
  try {
    await mkdir(hooksDir);
    // An empty hooks directory keeps the hooks of the repository from running.
    const config = [`core.hooksPath=${hooksDir}`, ...LFS_CONFIG].flatMap(entry => ['-c', entry]);
    try {
      await git([...config, 'worktree', 'add', '--quiet', '--detach', root, commit], { cwd });
    } catch (error) {
      throw new TemporaryWorktreeError(`Cannot create a temporary worktree of "${ref}".`, commit, error);
    }
    return await callback({
      commit,
      root,
      cwd: join(root, subDir),
      toOriginalPath: path => join(topLevel, relative(root, path)),
    });
  } finally {
    // Never a repository-wide `git worktree prune`, which would also drop other stale registrations.
    await git(['worktree', 'remove', '--force', root], { cwd }).catch(() => '');
    await rm(tempDir, { recursive: true, force: true });
  }
}
