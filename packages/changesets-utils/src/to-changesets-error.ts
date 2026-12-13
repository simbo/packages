import { GitRepositoryError } from '@simbo/git-repository';

import { MissingHistoryError } from './errors.js';

/**
 * Turns the reasons of a `GitRepositoryError` for a ref into the errors of
 * this package.
 *
 * @param error - The error of `@simbo/git-repository`.
 * @param ref - The Git ref.
 * @param missing - What a shallow clone may lack: the merge base or the commit of the ref.
 * @returns The error to throw; other errors unchanged.
 */
export function toChangesetsError(error: unknown, ref: string, missing: 'merge-base' | 'commit'): unknown {
  if (!(error instanceof GitRepositoryError)) return error;
  switch (error.reason) {
    case 'missing-history': {
      return new MissingHistoryError(ref, { cause: error, missing });
    }
    case 'unknown-ref': {
      // The message names the ref that is unknown, which may also be `HEAD`.
      return new Error(error.message, { cause: error });
    }
    case 'no-merge-base': {
      return new Error(`HEAD and "${ref}" have no history in common.`, { cause: error });
    }
    default: {
      return error;
    }
  }
}
