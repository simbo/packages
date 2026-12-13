import { git } from '@simbo/git-exec';
import { createGitFixture } from '@simbo/git-fixture';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REPOSITORY_ENV, REPOSITORY_ENV_VARIABLES } from './repository-env.js';

describe('REPOSITORY_ENV_VARIABLES', () => {
  it('lists the local environment variables of the installed Git, except the configuration of git -c', async () => {
    const local = await git(['rev-parse', '--local-env-vars']);
    const expected = local.split('\n').filter(name => name !== 'GIT_CONFIG_PARAMETERS' && name !== 'GIT_CONFIG_COUNT');

    expect(new Set(REPOSITORY_ENV_VARIABLES)).toEqual(new Set(expected));
    expect(REPOSITORY_ENV_VARIABLES).toHaveLength(expected.length);
  });
});

describe('REPOSITORY_ENV', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('removes the variables of the list from the environment of a Git command', async () => {
    await using repo = await createGitFixture();
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    for (const name of REPOSITORY_ENV_VARIABLES) {
      vi.stubEnv(name, '/missing');
    }

    await expect(git(['rev-parse', '--absolute-git-dir'], { cwd: repo.dir })).rejects.toThrow();
    await expect(git(['rev-parse', '--absolute-git-dir'], { cwd: repo.dir, env: REPOSITORY_ENV })).resolves.toBe(
      repo.path('.git'),
    );
    expect(Object.isFrozen(REPOSITORY_ENV)).toBe(true);
  });
});
