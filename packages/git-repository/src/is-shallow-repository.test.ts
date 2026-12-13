import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { isShallowRepository } from './is-shallow-repository.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('isShallowRepository', () => {
  let repo: GitFixture;
  let dir: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    await repo.commit('second', { 'index.ts': 'export {};\n' });
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('returns false for a repository with its complete history', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`);

    await expect(isShallowRepository({ cwd: repo.dir })).resolves.toBe(false);
    await expect(isShallowRepository({ cwd: clone.dir })).resolves.toBe(false);
  });

  it('returns true for a shallow clone, also from a subdirectory', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });
    await clone.write('src/index.ts', 'export {};\n');

    await expect(isShallowRepository({ cwd: clone.dir })).resolves.toBe(true);
    await expect(isShallowRepository({ cwd: clone.path('src') })).resolves.toBe(true);
  });

  it('returns false after the history of a shallow clone was fetched', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });
    await clone.git(['fetch', '--quiet', '--unshallow']);

    await expect(isShallowRepository({ cwd: clone.dir })).resolves.toBe(false);
  });

  it('rejects with the reason no-repository outside a repository', async () => {
    const rejection = await isShallowRepository({ cwd: dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({ reason: 'no-repository' });
    expect((rejection as Error).cause).toBeInstanceOf(GitError);
  });

  it('rejects with the reason no-repository for a missing directory', async () => {
    await expect(isShallowRepository({ cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('checks the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(isShallowRepository()).resolves.toBe(false);
    } finally {
      chdir(previous);
    }
  });

  it('rejects with a GitError if Git cannot be started', async () => {
    vi.stubEnv('PATH', '');

    const rejection = await isShallowRepository({ cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitError);
    expect(rejection).toMatchObject({ exitCode: undefined });
  });

  it('runs Git with the environment variables of env', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });
    vi.stubEnv('GIT_DIR', repo.path('.git'));

    await expect(isShallowRepository({ cwd: clone.dir })).resolves.toBe(false);
    await expect(isShallowRepository({ cwd: clone.dir, env: { GIT_DIR: undefined } })).resolves.toBe(true);
  });
});
