import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { resolveCommit } from './resolve-commit.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('resolveCommit', () => {
  let repo: GitFixture;
  let dir: string;
  let first: string;
  let second: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    first = await repo.git(['rev-parse', 'HEAD']);
    second = await repo.commit('second', { 'index.ts': 'export {};\n' });
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('resolves HEAD, a branch, a relative ref and an abbreviated SHA', async () => {
    await repo.git(['branch', 'feature', first]);

    await expect(resolveCommit('HEAD', { cwd: repo.dir })).resolves.toBe(second);
    await expect(resolveCommit('feature', { cwd: repo.dir })).resolves.toBe(first);
    await expect(resolveCommit('HEAD~1', { cwd: repo.dir })).resolves.toBe(first);
    await expect(resolveCommit(first.slice(0, 10), { cwd: repo.dir })).resolves.toBe(first);
  });

  it('resolves an annotated tag to its commit', async () => {
    await repo.git(['tag', '--annotate', '--message', 'Release', 'v1.0.0', first]);

    await expect(resolveCommit('v1.0.0', { cwd: repo.dir })).resolves.toBe(first);
  });

  it('resolves from a subdirectory of the repository', async () => {
    await repo.write('src/index.ts', 'export {};\n');

    await expect(resolveCommit('HEAD', { cwd: repo.path('src') })).resolves.toBe(second);
  });

  it('rejects with the reason unknown-ref for a missing ref', async () => {
    const rejection = await resolveCommit('missing', { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      name: 'GitRepositoryError',
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
    expect((rejection as Error).cause).toBeInstanceOf(GitError);
  });

  it('rejects with the reason missing-history for a missing ref in a shallow clone', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });

    const rejection = await resolveCommit('missing', { cwd: clone.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'missing-history',
      message:
        'Cannot resolve the Git ref "missing" to a commit. The clone is shallow, so the history may be incomplete.',
    });
    expect((rejection as Error).cause).toBeInstanceOf(GitError);
    await expect(resolveCommit('HEAD~1', { cwd: clone.dir })).rejects.toMatchObject({ reason: 'missing-history' });
  });

  it('rejects with the reason unknown-ref for a missing ref in a complete clone', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`);

    await expect(resolveCommit('missing', { cwd: clone.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
    await expect(resolveCommit('HEAD~1', { cwd: clone.dir })).resolves.toBe(first);
  });

  it('rejects with the reason unknown-ref for an object that is no commit', async () => {
    const tree = await repo.git(['rev-parse', 'HEAD^{tree}']);

    await expect(resolveCommit(tree, { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
  });

  it('rejects with the reason unknown-ref for a ref that starts with a dash', async () => {
    await expect(resolveCommit('--all', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
    await expect(resolveCommit('--short', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
  });

  it('rejects with the reason unknown-ref for a negated ref', async () => {
    const rejection = await resolveCommit('^HEAD', { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "^HEAD" to a commit.',
      cause: undefined,
    });
  });

  it('rejects with the reason unknown-ref for a ref that Git fails on fatally', async () => {
    const rejection = await resolveCommit('HEAD@{99}', { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toMatchObject({ reason: 'unknown-ref' });
    expect(rejection).toHaveProperty('cause.exitCode', 128);
  });

  it('rejects with the reason no-repository outside a repository', async () => {
    const rejection = await resolveCommit('HEAD', { cwd: dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'no-repository',
      message: `Git cannot open a repository from "${dir}".`,
    });
  });

  it('rejects with the reason no-repository for a missing directory', async () => {
    await expect(resolveCommit('HEAD', { cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('resolves in the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(resolveCommit('HEAD')).resolves.toBe(second);
    } finally {
      chdir(previous);
    }
  });

  it('rejects with a GitError if Git cannot be started', async () => {
    vi.stubEnv('PATH', '');

    const rejection = await resolveCommit('HEAD', { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitError);
    expect(rejection).toMatchObject({ exitCode: undefined });
  });

  it('runs Git with the environment variables of env', async () => {
    await using other = await createGitFixture({ files: { 'other.txt': 'other\n' } });
    // Git sets GIT_DIR for hooks, which points Git to another repository than cwd.
    vi.stubEnv('GIT_DIR', other.path('.git'));

    await expect(resolveCommit('HEAD', { cwd: repo.dir })).resolves.toBe(await other.git(['rev-parse', 'HEAD']));
    await expect(resolveCommit('HEAD', { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toBe(second);
    await expect(resolveCommit('missing', { cwd: repo.dir, env: { GIT_DIR: undefined } })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
    await expect(
      resolveCommit('HEAD', { cwd: repo.dir, env: { GIT_DIR: join(dir, 'missing') } }),
    ).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });
});
