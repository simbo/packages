import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { countCommits } from './count-commits.js';
import { GitRepositoryError } from './git-repository-error.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 *
 * The upstream repository has `main` with two commits and `feature` with one
 * more. The clone has the local branch `work` on top of `origin/feature` with
 * two more commits, five in all.
 */
describe('countCommits', () => {
  let repo: GitFixture;
  let clone: GitFixture;
  let dir: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    await repo.commit('second', { 'a.txt': 'a\n' });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { 'b.txt': 'b\n' });
    await repo.git(['switch', '--quiet', 'main']);
    clone = await cloneGitFixture(`file://${repo.dir}`);
    await clone.git(['switch', '--quiet', '--create', 'work', 'origin/feature']);
    await clone.commit('work 1', { 'c.txt': 'c\n' });
    await clone.commit('work 2', { 'd.txt': 'd\n' });
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await clone.cleanup();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('counts the commits reachable from the included revisions', async () => {
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'] })).resolves.toBe(5);
    await expect(countCommits({ cwd: clone.dir, include: ['origin/main', 'origin/feature'] })).resolves.toBe(3);
  });

  it('leaves out the commits reachable from the excluded revisions', async () => {
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'], exclude: ['origin/main'] })).resolves.toBe(3);
    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], exclude: ['origin/main', 'origin/feature'] }),
    ).resolves.toBe(2);
  });

  it('leaves out the commits on remote-tracking branches', async () => {
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: true })).resolves.toBe(2);
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: false })).resolves.toBe(5);
  });

  it('keeps the commits of excepted remote-tracking branches', async () => {
    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['feature'] } }),
    ).resolves.toBe(3);
    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['main'] } }),
    ).resolves.toBe(2);
    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: [] } }),
    ).resolves.toBe(2);
  });

  it('does not let the symbolic HEAD of a remote keep an excepted branch out', async () => {
    await clone.git(['remote', 'set-head', 'origin', 'feature']);

    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['feature'] } }),
    ).resolves.toBe(3);
  });

  it('excepts a branch by its exact name, not by a suffix', async () => {
    await repo.git(['branch', 'release/feature', 'feature']);
    await clone.git(['fetch', '--quiet', 'origin']);

    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['feature'] } }),
    ).resolves.toBe(2);
  });

  it('keeps a branch named HEAD below a path out, unlike the symbolic HEAD', async () => {
    await repo.git(['branch', 'release/HEAD', 'feature']);
    await clone.git(['fetch', '--quiet', 'origin']);

    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['feature'] } }),
    ).resolves.toBe(2);
  });

  it('excepts a branch on every remote, also one whose name contains a slash', async () => {
    await clone.git(['remote', 'add', 'team/upstream', `file://${repo.dir}`]);
    await clone.git(['fetch', '--quiet', 'team/upstream']);

    await expect(
      countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['feature'] } }),
    ).resolves.toBe(3);
  });

  it('does not read a revision that starts with a dash as an option', async () => {
    await clone.git(['update-ref', 'refs/heads/-dash', 'origin/main']);

    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'], exclude: ['-dash'] })).resolves.toBe(3);
    await expect(countCommits({ cwd: clone.dir, include: ['--all'] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('rejects with the reason unknown-ref for a missing revision', async () => {
    const rejection = await countCommits({ cwd: clone.dir, include: ['HEAD'], exclude: ['missing'] }).catch(
      (error: unknown) => error,
    );

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
    expect((rejection as Error).cause).toBeInstanceOf(GitError);
  });

  it('rejects with the reason unknown-ref for a range or a negated revision', async () => {
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD~1..HEAD'] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
    await expect(countCommits({ cwd: clone.dir, include: ['^HEAD'] })).rejects.toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "^HEAD" to a commit.',
    });
  });

  it('counts the fetched commits of a shallow clone and rejects missing history', async () => {
    await using shallow = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });

    await expect(countCommits({ cwd: shallow.dir, include: ['HEAD'] })).resolves.toBe(1);
    await expect(countCommits({ cwd: shallow.dir, include: ['HEAD~1'] })).rejects.toMatchObject({
      reason: 'missing-history',
    });
  });

  it('throws a TypeError for a selection without included revisions', async () => {
    await expect(countCommits({ cwd: dir, include: [] })).rejects.toThrow(TypeError);
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(countCommits({ cwd: dir, include: ['HEAD'] })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(countCommits({ cwd: join(dir, 'missing'), include: ['HEAD'] })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('counts in the current working directory by default', async () => {
    const previous = cwd();
    chdir(clone.dir);
    try {
      await expect(countCommits({ include: ['HEAD'] })).resolves.toBe(5);
    } finally {
      chdir(previous);
    }
  });

  it('rejects with a GitError if Git cannot be started', async () => {
    vi.stubEnv('PATH', '');

    const rejection = await countCommits({ cwd: clone.dir, include: ['HEAD'] }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitError);
  });

  it('runs Git with the environment variables of env', async () => {
    vi.stubEnv('GIT_DIR', repo.path('.git'));
    const env = { GIT_DIR: undefined };

    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'] })).resolves.toBe(
      await countCommits({ cwd: repo.dir, include: ['HEAD'], env }),
    );
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'], env })).resolves.toBe(5);
    await expect(countCommits({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: true, env })).resolves.toBe(
      2,
    );
  });
});
