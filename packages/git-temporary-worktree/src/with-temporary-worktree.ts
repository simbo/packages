import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { devNull, tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { cwd as processCwd, env as processEnv } from 'node:process';

import { git } from '@simbo/git-exec';
import { resolveCommit } from '@simbo/git-repository';

import type { TemporaryWorktree, TemporaryWorktreeOptions } from './git-temporary-worktree.types.js';
import { getRepositoryEnv } from './repository-env.js';
import { TemporaryWorktreeError } from './temporary-worktree-error.js';
import { toCheckoutError } from './to-checkout-error.js';

/**
 * The configuration that keeps commands of the repository from running during
 * the checkout: its hooks, the Git LFS filter, so that the checkout needs no
 * network access and LFS files stay pointer files, and the file system
 * monitor.
 */
const CHECKOUT_CONFIG = [
  `core.hooksPath=${devNull}`,
  'filter.lfs.smudge=',
  'filter.lfs.process=',
  'filter.lfs.required=false',
  'core.fsmonitor=false',
].flatMap(entry => ['-c', entry]);

/**
 * The `git rev-parse` options that locate `cwd`. `--show-cdup` prints nothing
 * outside a working tree, so it comes last.
 */
const LOCATE_OPTIONS = ['--is-bare-repository', '--is-inside-work-tree', '--git-dir', '--show-cdup'];

/**
 * Runs a callback against a temporary detached Git worktree of a ref and
 * removes the worktree afterwards, also if the callback throws.
 *
 * The ref is resolved to a commit with `resolveCommit()` of
 * `@simbo/git-repository` first. The checkout runs no hooks of the repository,
 * such as `post-checkout`, no Git LFS filter and no file system monitor, so it
 * needs no network access; LFS files stay pointer files. Other filters that
 * the configuration of the repository defines still run.
 *
 * Git runs without the variables that tie it to the repository of the caller,
 * such as `GIT_DIR` and `GIT_INDEX_FILE` that Git sets for hooks, so the
 * repository is always the one of `cwd`. `process.env` stays unchanged; the
 * callback receives the same environment as `env` for its own commands.
 *
 * The worktree is registered in the repository while the callback runs. It is
 * removed with `git worktree remove --force` afterwards; if that fails, for
 * example because the callback initialized submodules in the worktree, the
 * stale registration is dropped by the next `git worktree prune` or `git gc`.
 *
 * @param ref - The ref to check out, such as a branch, a tag, `HEAD~1` or a SHA.
 * @param callback - Receives the temporary worktree; its result is returned.
 * @param options - The directory in the repository.
 * @returns A promise that resolves to the result of the callback.
 * @throws {GitRepositoryError} of `@simbo/git-repository` with the reason `unknown-ref` if the ref does not resolve to
 * a commit, `missing-history` if the ref is missing in a shallow clone, or `no-repository` if Git cannot open a
 * repository from `cwd`.
 * @throws {TemporaryWorktreeError} with the reason `outside-working-tree` if `cwd` is inside the Git directory of a
 * repository with a working tree, or `checkout-failed` if Git cannot create the worktree.
 * @throws {GitError} of `@simbo/git-exec` if Git cannot be started or is terminated.
 * @throws {unknown} The error of the callback, unchanged.
 */
export async function withTemporaryWorktree<T>(
  ref: string,
  callback: (worktree: TemporaryWorktree) => Promise<T>,
  options: TemporaryWorktreeOptions = {},
): Promise<T> {
  const { cwd = processCwd() } = options;
  const gitEnv = await getRepositoryEnv();
  const commit = await resolveCommit(ref, { cwd, env: gitEnv });
  const [topLevel, subDir] = await locate(cwd, commit, gitEnv);

  const tempRoot = await realpath(tmpdir());
  const tempDir = await mkdtemp(join(tempRoot, 'git-temporary-worktree-'));
  const root = join(tempDir, 'worktree');
  try {
    try {
      await git([...CHECKOUT_CONFIG, 'worktree', 'add', '--quiet', '--detach', root, commit], {
        cwd,
        env: gitEnv,
      });
    } catch (error) {
      throw toCheckoutError(error, ref, commit);
    }
    return await callback({
      commit,
      root,
      cwd: join(root, subDir),
      toOriginalPath: path => toOriginalPath(path, root, topLevel),
      env: { ...processEnv, ...gitEnv },
    });
  } finally {
    // Never a repository-wide `git worktree prune`, which would also drop other stale registrations.
    await git(['worktree', 'remove', '--force', root], { cwd, env: gitEnv }).catch(() => '');
    // The temporary directory is left to the system if it cannot be removed, so the error of the callback stays.
    await rm(tempDir, { recursive: true, force: true }).catch(() => false);
  }
}

/**
 * Finds the directory of `cwd` that becomes the root of the worktree.
 *
 * In a working tree, that is the top level, resolved from `cwd` as given, so
 * that mapped paths keep its symbolic links. In a bare repository, it is the
 * repository directory.
 *
 * @param cwd - A directory inside the repository.
 * @param commit - The full SHA of the commit, for the error.
 * @param env - The environment for Git without the variables of the caller's repository.
 * @returns The directory that becomes the root, and the path of `cwd` relative to it.
 * @throws {TemporaryWorktreeError} if `cwd` is inside the Git directory of a repository with a working tree.
 */
async function locate(
  cwd: string,
  commit: string,
  env: Readonly<Record<string, undefined>>,
): Promise<readonly [topLevel: string, subDir: string]> {
  const output = await git(['rev-parse', ...LOCATE_OPTIONS], { cwd, env });
  const [bare, insideWorkTree, gitDir = '', cdup = ''] = output.split('\n', LOCATE_OPTIONS.length);
  if (insideWorkTree === 'true') {
    const topLevel = resolve(cwd, cdup);
    return [topLevel, relative(topLevel, resolve(cwd))];
  }
  if (bare === 'true') {
    return [resolve(cwd, gitDir), ''];
  }
  throw new TemporaryWorktreeError(
    `The directory "${cwd}" is inside the Git directory, not in the working tree.`,
    'outside-working-tree',
    commit,
    undefined,
  );
}

/**
 * Maps a path in the temporary worktree to the same path in the repository.
 *
 * @param path - An absolute path in the temporary worktree.
 * @param root - The root of the temporary worktree.
 * @param topLevel - The directory of `cwd` that the root matches.
 * @returns The absolute path in the repository.
 * @throws {RangeError} if the path is relative or outside the temporary worktree.
 */
function toOriginalPath(path: string, root: string, topLevel: string): string {
  const relativePath = relative(root, path);
  if (relativePath === '..' || !isAbsolute(path) || isAbsolute(relativePath) || relativePath.startsWith(`..${sep}`)) {
    throw new RangeError(`The path "${path}" is not an absolute path in the temporary worktree.`);
  }
  return join(topLevel, relativePath);
}
