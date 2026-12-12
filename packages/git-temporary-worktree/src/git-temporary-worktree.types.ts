/**
 * The options of `withTemporaryWorktree()`.
 */
export interface TemporaryWorktreeOptions {
  /**
   * A directory inside the working tree of the Git repository, or a bare
   * repository.
   *
   * @default process.cwd()
   */
  cwd?: string;
}

/**
 * The temporary worktree that the callback of `withTemporaryWorktree()`
 * receives. It exists only until the promise of the callback settles.
 */
export interface TemporaryWorktree {
  /**
   * The full SHA of the commit that is checked out.
   */
  readonly commit: string;

  /**
   * The absolute path of the root of the temporary worktree.
   */
  readonly root: string;

  /**
   * The directory in the temporary worktree that matches `cwd`. It does not
   * exist if the commit does not contain it. In a bare repository, it is the
   * root.
   */
  readonly cwd: string;

  /**
   * Maps a path in the temporary worktree to the same path in the working
   * tree of `cwd`, with the symbolic links of `cwd` kept. In a bare
   * repository, the root maps to the repository directory.
   *
   * @param path - An absolute path in the temporary worktree.
   * @returns The absolute path in the working tree of `cwd`.
   * @throws {RangeError} if the path is relative or outside the temporary worktree.
   */
  toOriginalPath: (path: string) => string;
}

/**
 * Why the temporary worktree cannot be created:
 *
 * - `outside-working-tree`: `cwd` is inside the Git directory of a repository
 *   with a working tree, such as `.git`.
 * - `checkout-failed`: Git cannot create the worktree.
 */
export type TemporaryWorktreeErrorReason = 'outside-working-tree' | 'checkout-failed';
