import type { ChangesetProblem, MissingHistoryErrorOptions } from './changesets-utils.types.js';

/**
 * An error thrown when the Git history does not contain the merge base of
 * `HEAD` and a ref, or the commit of a ref, as in a shallow clone.
 */
export class MissingHistoryError extends Error {
  /**
   * The ref whose merge base or commit is missing.
   */
  public readonly ref: string;

  /**
   * Creates an error for a missing merge base or commit.
   *
   * @param ref - The ref whose merge base or commit is missing.
   * @param options - The options of the error, such as its `cause` and what is missing.
   */
  public constructor(ref: string, options: MissingHistoryErrorOptions = {}) {
    const { missing = 'merge-base', ...errorOptions } = options;
    const subject = missing === 'commit' ? `the commit of "${ref}"` : `the merge base of HEAD and "${ref}"`;
    super(
      `Cannot find ${subject} because the Git history is incomplete. ` +
        'Fetch the full history, for example with "fetch-depth: 0" for actions/checkout.',
      errorOptions,
    );
    this.name = 'MissingHistoryError';
    this.ref = ref;
  }
}

/**
 * An error thrown when changesets, the configuration, or the pre mode state
 * keep Changesets from versioning.
 */
export class InvalidChangesetsError extends Error {
  /**
   * All problems found.
   */
  public readonly problems: readonly ChangesetProblem[];

  /**
   * The absolute path of the root with `.changeset/`; the files of the
   * problems are relative to it. The functions of this package always set it.
   */
  public readonly rootDir?: string;

  /**
   * Creates an error for invalid changesets.
   *
   * @param problems - All problems found.
   * @param rootDir - The absolute path of the root with `.changeset/`.
   */
  public constructor(problems: readonly ChangesetProblem[], rootDir?: string) {
    const lines = problems.map(({ file, message }) => (file ? `${file}: ${message}` : message));
    super(`Invalid changesets:\n${lines.join('\n')}`);
    this.name = 'InvalidChangesetsError';
    this.problems = problems;
    if (rootDir !== undefined) this.rootDir = rootDir;
  }
}
