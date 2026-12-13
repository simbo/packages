import { GitRepositoryError } from '@simbo/git-repository';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRepository, monorepoFiles } from '../tests/repository.js';

import { withRevision } from './with-revision.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('withRevision()', () => {
  it('keeps a GitRepositoryError of the callback instead of blaming the ref', async () => {
    await using repo = await createRepository(monorepoFiles());
    const error = new GitRepositoryError('The merge base is missing.', 'missing-history', undefined);

    await expect(
      withRevision(repo.dir, 'main', async () => {
        throw error;
      }),
    ).rejects.toBe(error);
  });

  it('turns an unknown ref into an error that names it', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(withRevision(repo.dir, 'missing', async () => 'unreachable')).rejects.toThrow(
      'Cannot resolve the Git ref "missing" to a commit.',
    );
  });
});
