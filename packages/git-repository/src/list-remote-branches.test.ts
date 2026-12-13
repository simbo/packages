import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { listRemoteBranches } from './list-remote-branches.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('listRemoteBranches', () => {
  let repo: GitFixture;
  let clone: GitFixture;
  let dir: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    await repo.git(['branch', 'feature/login']);
    await repo.git(['update-ref', 'refs/heads/-dash', 'HEAD']);
    clone = await cloneGitFixture(`file://${repo.dir}`);
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await clone.cleanup();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('lists the remote-tracking branches without the symbolic HEAD', async () => {
    await expect(clone.git(['rev-parse', '--verify', 'refs/remotes/origin/HEAD'])).resolves.toMatch(/^[\da-f]+$/u);

    await expect(listRemoteBranches({ cwd: clone.dir })).resolves.toEqual([
      { remote: 'origin', name: '-dash', ref: 'refs/remotes/origin/-dash' },
      { remote: 'origin', name: 'feature/login', ref: 'refs/remotes/origin/feature/login' },
      { remote: 'origin', name: 'main', ref: 'refs/remotes/origin/main' },
    ]);
  });

  it('splits by the configured remotes when a remote name contains a slash', async () => {
    await clone.git(['remote', 'add', 'team/upstream', `file://${repo.dir}`]);
    await clone.git(['fetch', '--quiet', 'team/upstream']);

    const branches = await listRemoteBranches({ cwd: clone.dir, remote: 'team/upstream' });

    expect(branches).toEqual([
      { remote: 'team/upstream', name: '-dash', ref: 'refs/remotes/team/upstream/-dash' },
      { remote: 'team/upstream', name: 'feature/login', ref: 'refs/remotes/team/upstream/feature/login' },
      { remote: 'team/upstream', name: 'main', ref: 'refs/remotes/team/upstream/main' },
    ]);
    await expect(listRemoteBranches({ cwd: clone.dir })).resolves.toHaveLength(6);
    await expect(listRemoteBranches({ cwd: clone.dir, remote: 'team' })).rejects.toMatchObject({
      reason: 'missing-remote',
    });
  });

  it('lists the branches of one remote only', async () => {
    await clone.git(['remote', 'add', 'upstream', `file://${repo.dir}`]);
    await clone.git(['fetch', '--quiet', 'upstream']);

    const branches = await listRemoteBranches({ cwd: clone.dir, remote: 'origin' });

    expect(branches.map(({ remote }) => remote)).toEqual(['origin', 'origin', 'origin']);
  });

  it('does not read a remote name that starts with a dash as an option', async () => {
    await clone.git(['remote', 'add', '--', '-r', `file://${repo.dir}`]);
    await clone.git(['fetch', '--quiet', '--end-of-options', '-r']);

    const branches = await listRemoteBranches({ cwd: clone.dir, remote: '-r' });

    expect(branches.map(({ ref }) => ref)).toEqual([
      'refs/remotes/-r/-dash',
      'refs/remotes/-r/feature/login',
      'refs/remotes/-r/main',
    ]);
    await expect(listRemoteBranches({ cwd: clone.dir, remote: '--all' })).rejects.toMatchObject({
      reason: 'missing-remote',
    });
  });

  it('splits a ref of no configured remote after its first path segment', async () => {
    await clone.git(['update-ref', 'refs/remotes/mirror/feature/x', 'HEAD']);
    await clone.git(['update-ref', 'refs/remotes/lonely', 'HEAD']);

    await expect(listRemoteBranches({ cwd: clone.dir, remote: 'mirror' })).resolves.toEqual([
      { remote: 'mirror', name: 'feature/x', ref: 'refs/remotes/mirror/feature/x' },
    ]);
    const all = await listRemoteBranches({ cwd: clone.dir });
    expect(all.map(({ ref }) => ref)).not.toContain('refs/remotes/lonely');
  });

  it('returns an empty list for a repository without remotes', async () => {
    await expect(listRemoteBranches({ cwd: repo.dir })).resolves.toEqual([]);
  });

  it('rejects with the reason missing-remote for a remote that does not exist', async () => {
    const rejection = await listRemoteBranches({ cwd: clone.dir, remote: 'upstream' }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'missing-remote',
      message: 'The Git remote "upstream" does not exist.',
    });
  });

  it('returns an empty list for a configured remote without branches', async () => {
    await clone.git(['remote', 'add', 'upstream', `file://${repo.dir}`]);

    await expect(listRemoteBranches({ cwd: clone.dir, remote: 'upstream' })).resolves.toEqual([]);
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(listRemoteBranches({ cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(listRemoteBranches({ cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('reads from the current working directory by default', async () => {
    const previous = cwd();
    chdir(clone.dir);
    try {
      await expect(listRemoteBranches()).resolves.toHaveLength(3);
    } finally {
      chdir(previous);
    }
  });

  it('rejects with a GitError if Git cannot be started', async () => {
    vi.stubEnv('PATH', '');

    const rejection = await listRemoteBranches({ cwd: clone.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitError);
    expect(rejection).toMatchObject({ exitCode: undefined });
  });

  it('runs Git with the environment variables of env', async () => {
    const branches = await listRemoteBranches({ cwd: clone.dir });
    vi.stubEnv('GIT_DIR', repo.path('.git'));

    await expect(listRemoteBranches({ cwd: clone.dir })).resolves.toEqual([]);
    await expect(listRemoteBranches({ cwd: clone.dir, env: { GIT_DIR: undefined } })).resolves.toEqual(branches);
  });
});
