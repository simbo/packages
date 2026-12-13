import { env } from 'node:process';

import { getInput } from '@actions/core';
import { GitHubRepositoryFormatError, parseGitHubRepository, type Repository } from '@simbo/github-utils';

/**
 * Parses a repository input in the format `owner/repo`.
 *
 * If the input is empty or not set, the repository the workflow runs in is used,
 * from the environment variable `GITHUB_REPOSITORY`. Surrounding whitespace is
 * ignored.
 *
 * @param name - The name of the input.
 * @returns The owner and the name of the repository.
 * @throws {Error} if neither the input nor `GITHUB_REPOSITORY` is set, or the
 * value is not in the format `owner/repo`.
 */
export function parseRepository(name = 'repository'): Repository {
  const value = getInput(name) || (env.GITHUB_REPOSITORY ?? '');
  if (value === '') {
    throw new Error(`Input required: "${name}" (GITHUB_REPOSITORY is not set either).`);
  }
  // Only owner/repo: the result has no host, so a value with a host is rejected.
  if (value.trim().split('/').length !== 2) throw invalidInput(name, value);
  try {
    const { owner, name: repo } = parseGitHubRepository(value);
    return { owner, repo };
  } catch (error) {
    if (!(error instanceof GitHubRepositoryFormatError)) throw error;
    throw invalidInput(name, value, error);
  }
}

/**
 * Creates the error for an invalid repository input.
 *
 * @param name - The name of the input.
 * @param value - The value.
 * @param cause - The error of parsing, if any.
 * @returns The error.
 */
function invalidInput(name: string, value: string, cause?: unknown): Error {
  return new Error(
    `Invalid input "${name}": "${value}" (expected "owner/repo").`,
    cause === undefined ? undefined : { cause },
  );
}
