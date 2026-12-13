import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getRemoteUrl } from './get-remote-url.js';
import { GitRepositoryError } from './git-repository-error.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('getRemoteUrl', () => {
  let repo: GitFixture;
  let dir: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('returns the URL of origin by default', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`);

    await expect(getRemoteUrl({ cwd: clone.dir })).resolves.toBe(`file://${repo.dir}`);
  });

  it('returns the URL of a named remote', async () => {
    await repo.git(['remote', 'add', 'upstream', 'git@github.com:owner/name.git']);

    await expect(getRemoteUrl({ cwd: repo.dir, remote: 'upstream' })).resolves.toBe('git@github.com:owner/name.git');
  });

  it('applies URL rewrites from the Git configuration', async () => {
    await repo.git(['remote', 'add', 'origin', 'gh:owner/name.git']);
    await repo.git(['config', 'url.https://github.com/.insteadOf', 'gh:']);

    await expect(getRemoteUrl({ cwd: repo.dir, remote: 'origin' })).resolves.toBe('https://github.com/owner/name.git');
  });

  it('rejects with the reason missing-remote for a remote that does not exist', async () => {
    const rejection = await getRemoteUrl({ cwd: repo.dir, remote: 'origin' }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'missing-remote',
      message: 'The Git remote "origin" does not exist.',
    });
    expect((rejection as Error).cause).toBeInstanceOf(GitError);
  });

  it('does not read a remote name that starts with a dash as an option', async () => {
    await repo.git(['remote', 'add', 'origin', 'https://github.com/owner/name.git']);

    await expect(getRemoteUrl({ cwd: repo.dir, remote: '--push' })).rejects.toMatchObject({
      reason: 'missing-remote',
      message: 'The Git remote "--push" does not exist.',
    });
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(getRemoteUrl({ cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(getRemoteUrl({ cwd: join(dir, 'missing') })).rejects.toMatchObject({ reason: 'no-repository' });
  });

  it('reads from the current working directory by default', async () => {
    await repo.git(['remote', 'add', 'origin', 'https://github.com/owner/name.git']);
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(getRemoteUrl()).resolves.toBe('https://github.com/owner/name.git');
    } finally {
      chdir(previous);
    }
  });

  it('rejects with a GitError if Git cannot be started', async () => {
    vi.stubEnv('PATH', '');

    const rejection = await getRemoteUrl({ cwd: repo.dir, remote: 'origin' }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitError);
    expect(rejection).toMatchObject({ exitCode: undefined });
  });

  it('runs Git with the environment variables of env', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`);
    vi.stubEnv('GIT_DIR', repo.path('.git'));

    await expect(getRemoteUrl({ cwd: clone.dir })).rejects.toMatchObject({ reason: 'missing-remote' });
    await expect(getRemoteUrl({ cwd: clone.dir, env: { GIT_DIR: undefined } })).resolves.toBe(`file://${repo.dir}`);
  });
});
