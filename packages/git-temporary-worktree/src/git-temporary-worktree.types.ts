/**
 * The options of `withTemporaryWorktree()`.
 */
export interface TemporaryWorktreeOptions {
  /**
   * A directory inside the working tree of the Git repository.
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
   * exist if the commit does not contain it.
   */
  readonly cwd: string;

  /**
   * Maps a path in the temporary worktree to the same path in the working
   * tree of `cwd`, with the symbolic links of `cwd` kept.
   *
   * @param path - An absolute path in the temporary worktree.
   * @returns The absolute path in the working tree of `cwd`.
   */
  toOriginalPath: (path: string) => string;
}
