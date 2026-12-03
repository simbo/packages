import type { RefNameProblemReason } from './git-refs.types.js';

/**
 * An error thrown when Git does not allow a ref name.
 */
export class GitRefNameError extends Error {
  public override readonly name = 'GitRefNameError';

  /**
   * The ref name.
   */
  public readonly refName: string;

  /**
   * Why Git does not allow the name.
   */
  public readonly reason: RefNameProblemReason;

  /**
   * Creates an error for a ref name.
   *
   * @param refName - The ref name.
   * @param reason - Why Git does not allow the name.
   * @param problem - What makes the name invalid, such as `contains ".."`.
   */
  public constructor(refName: string, reason: RefNameProblemReason, problem: string) {
    super(`Invalid Git ref name "${refName}": it ${problem}.`);
    this.refName = refName;
    this.reason = reason;
  }
}
