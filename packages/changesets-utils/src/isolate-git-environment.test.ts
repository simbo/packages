import { env } from 'node:process';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { isolateGitEnvironment } from './isolate-git-environment.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('isolateGitEnvironment()', () => {
  it('removes the variables that tie Git to one repository until it is released', () => {
    vi.stubEnv('GIT_DIR', '/repo/.git/worktrees/feature');
    vi.stubEnv('GIT_INDEX_FILE', '.git/index');
    vi.stubEnv('GIT_AUTHOR_NAME', 'Someone');

    const release = isolateGitEnvironment();

    expect(env.GIT_DIR).toBeUndefined();
    expect(env.GIT_INDEX_FILE).toBeUndefined();
    expect(env.GIT_AUTHOR_NAME).toBe('Someone');

    release();

    expect(env.GIT_DIR).toBe('/repo/.git/worktrees/feature');
    expect(env.GIT_INDEX_FILE).toBe('.git/index');
  });

  it('restores the variables only when the last concurrent caller releases them', () => {
    vi.stubEnv('GIT_INDEX_FILE', '/repo/.git/index');

    const first = isolateGitEnvironment();
    const second = isolateGitEnvironment();
    first();
    first();

    expect(env.GIT_INDEX_FILE).toBeUndefined();

    second();

    expect(env.GIT_INDEX_FILE).toBe('/repo/.git/index');
  });

  it('does not add variables that were not set', () => {
    vi.stubEnv('GIT_WORK_TREE', undefined);

    isolateGitEnvironment()();

    expect('GIT_WORK_TREE' in env).toBe(false);
  });
});
