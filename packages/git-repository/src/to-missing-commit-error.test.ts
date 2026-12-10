import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { toMissingCommitError } from './to-missing-commit-error.js';

describe('toMissingCommitError', () => {
  let dir: string;

  beforeEach(async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('keeps the reason and the cause if the check for a shallow clone fails', async () => {
    const cause = new Error('rev-parse failed');

    const error = await toMissingCommitError('Cannot resolve "main".', 'unknown-ref', cause, dir);

    expect(error).toBeInstanceOf(GitRepositoryError);
    expect(error).toMatchObject({ reason: 'unknown-ref', message: 'Cannot resolve "main".' });
    expect(error.cause).toBe(cause);
  });
});
