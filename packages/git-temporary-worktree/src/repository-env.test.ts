import { git } from '@simbo/git-exec';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getRepositoryEnv } from './repository-env.js';

describe('getRepositoryEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('removes the local environment variables of the installed Git, except the configuration of git -c', async () => {
    const local = (await git(['rev-parse', '--local-env-vars'])).split('\n');

    const env = await getRepositoryEnv();

    expect(Object.keys(env).toSorted((a, b) => a.localeCompare(b))).toEqual(
      local
        .filter(name => name !== 'GIT_CONFIG_PARAMETERS' && name !== 'GIT_CONFIG_COUNT')
        .toSorted((a, b) => a.localeCompare(b)),
    );
    expect(env).toHaveProperty('GIT_DIR', undefined);
    expect(env).toHaveProperty('GIT_INDEX_FILE', undefined);
    expect(Object.values(env)).not.toContain(expect.any(String));
    expect(Object.isFrozen(env)).toBe(true);
    await expect(getRepositoryEnv()).resolves.toBe(env);
  });

  it('asks Git again after a failure', async () => {
    vi.resetModules();
    const { getRepositoryEnv: getFreshRepositoryEnv } = await import('./repository-env.js');
    vi.stubEnv('PATH', '');

    await expect(getFreshRepositoryEnv()).rejects.toMatchObject({ name: 'GitError' });

    vi.unstubAllEnvs();
    await expect(getFreshRepositoryEnv()).resolves.toHaveProperty('GIT_DIR', undefined);
  });
});
