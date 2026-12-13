import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { git } from '@simbo/git-exec';

import { isolateGitEnvironment } from './isolate-git-environment.js';
import { resolveRef } from './resolve-ref.js';

/**
 * The configuration that keeps the Git LFS filter from running, so that the
 * checkout needs no network access, and the file system monitor of the
 * repository from starting. An empty `core.hooksPath` directory keeps the
 * hooks of the repository, such as `post-checkout`, from running too.
 */
const CHECKOUT_CONFIG = [
  'filter.lfs.smudge=',
  'filter.lfs.process=',
  'filter.lfs.required=false',
  'core.fsmonitor=false',
];

/**
 * Runs a callback in a temporary detached Git worktree of a ref and removes
 * the worktree afterwards, also if the callback throws.
 *
 * Hooks of the repository, the Git LFS filter, and the file system monitor
 * do not run; LFS files stay pointer files. While it runs, the variables that
 * tie Git to one repository, such as `GIT_INDEX_FILE` and `GIT_DIR` that Git
 * sets for hooks, are removed from `process.env`, so that neither the checkout
 * nor the Git commands of the callback touch the index or the worktree of the
 * caller.
 *
 * @param cwd - A directory inside the repository.
 * @param ref - The Git ref to check out.
 * @param callback - Receives the directory in the worktree that matches `cwd`,
 * which may not exist at the ref, and a function that maps a path in the
 * worktree to the same path in the repository of `cwd`.
 * @returns The result of the callback.
 * @throws {MissingHistoryError} if the ref is missing from a shallow clone.
 * @throws {Error} if the ref is unknown or the worktree cannot be created.
 */
export async function withRevision<T>(
  cwd: string,
  ref: string,
  callback: (revisionCwd: string, toOriginalPath: (path: string) => string) => Promise<T>,
): Promise<T> {
  const release = isolateGitEnvironment();
  try {
    return await checkOut(cwd, ref, callback);
  } finally {
    release();
  }
}

/**
 * Checks a ref out into a temporary worktree, runs the callback, and removes
 * the worktree again.
 *
 * @param cwd - A directory inside the repository.
 * @param ref - The Git ref to check out.
 * @param callback - The callback of `withRevision()`.
 * @returns The result of the callback.
 */
async function checkOut<T>(
  cwd: string,
  ref: string,
  callback: (revisionCwd: string, toOriginalPath: (path: string) => string) => Promise<T>,
): Promise<T> {
  const commit = await resolveRef(cwd, ref);
  // Resolved from `cwd` as given, so that paths keep symbolic links as without a ref.
  const topLevel = resolve(cwd, await git(['rev-parse', '--show-cdup'], { cwd }));
  const subDir = relative(topLevel, resolve(cwd));

  const tempRoot = await realpath(tmpdir());
  const tempDir = await mkdtemp(join(tempRoot, 'changesets-utils-'));
  const hooksDir = join(tempDir, 'hooks');
  const worktreeDir = join(tempDir, 'worktree');
  try {
    await mkdir(hooksDir);
    const config = [`core.hooksPath=${hooksDir}`, ...CHECKOUT_CONFIG].flatMap(entry => ['-c', entry]);
    await git([...config, 'worktree', 'add', '--quiet', '--detach', worktreeDir, commit], { cwd });
    // `getPackages()` finds the root also from a directory that does not exist at the ref.
    return await callback(join(worktreeDir, subDir), path => join(topLevel, relative(worktreeDir, path)));
  } finally {
    // A failed removal leaves a stale registration, which `git worktree prune` and `git gc` drop.
    await git(['worktree', 'remove', '--force', worktreeDir], { cwd }).catch(() => '');
    await rm(tempDir, { recursive: true, force: true });
  }
}
