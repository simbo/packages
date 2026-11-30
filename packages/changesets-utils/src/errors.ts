import type { ChangesetProblem } from './changesets-utils.types.js';

/**
 * An error thrown when the Git history does not contain the merge base of
 * `HEAD` and a ref, as in a shallow clone.
 */
export class MissingHistoryError extends Error {
  /**
   * The ref whose merge base is missing.
   */
  public readonly ref: string;

  /**
   * Creates an error for a missing merge base.
   *
   * @param ref - The ref whose merge base is missing.
   */
  public constructor(ref: string) {
    super(
      `Cannot find the merge base of HEAD and "${ref}" because the Git history is incomplete. ` +
        'Fetch the full history, for example with "fetch-depth: 0" for actions/checkout.',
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
   * Creates an error for invalid changesets.
   *
   * @param problems - All problems found.
   */
  public constructor(problems: readonly ChangesetProblem[]) {
    const lines = problems.map(({ file, message }) => (file ? `${file}: ${message}` : message));
    super(`Invalid changesets:\n${lines.join('\n')}`);
    this.name = 'InvalidChangesetsError';
    this.problems = problems;
  }
}
