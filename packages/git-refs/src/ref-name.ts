import { findRefNameProblem } from './find-ref-name-problem.js';
import { GitRefNameError } from './git-ref-name-error.js';
import type { RefNameOptions } from './git-refs.types.js';

/**
 * Checks whether Git allows a ref name, by the rules of `git check-ref-format`.
 *
 * @param name - The ref name.
 * @param options - Options like those of `git check-ref-format`.
 * @returns Whether Git allows the name.
 * @throws {TypeError} If both `branch` and `tag` are set.
 */
export function isValidRefName(name: string, options: RefNameOptions = {}): boolean {
  return findRefNameProblem(name, options) === undefined;
}

/**
 * Throws if Git does not allow a ref name, by the rules of
 * `git check-ref-format`.
 *
 * @param name - The ref name.
 * @param options - Options like those of `git check-ref-format`.
 * @throws {GitRefNameError} With the reason of the first problem.
 * @throws {TypeError} If both `branch` and `tag` are set.
 */
export function assertRefName(name: string, options: RefNameOptions = {}): void {
  const problem = findRefNameProblem(name, options);
  if (problem !== undefined) throw new GitRefNameError(name, problem.reason, problem.message);
}
