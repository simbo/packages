import { ExecFileError, formatCommand } from '@simbo/exec-file';

import type { GitErrorDetails } from './git-exec.types.js';

/**
 * An error thrown when a Git command fails.
 *
 * It is an `ExecFileError` with the output as text and the standard error
 * output trimmed.
 */
export class GitError extends ExecFileError<string> {
  /**
   * Creates an error for a failed Git command.
   *
   * @param message - The error message.
   * @param details - The details of the failed command.
   */
  public constructor(message: string, details: GitErrorDetails) {
    const { args, exitCode, signal, stdout = '', stderr, cause } = details;
    super(message, { file: 'git', args, command: formatCommand('git', args), exitCode, signal, stdout, stderr, cause });
    this.name = 'GitError';
  }
}
