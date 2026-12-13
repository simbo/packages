import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findMergeBase } from './find-merge-base.js';
import { GitRepositoryError } from './git-repository-error.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('findMergeBase', () => {
  let repo: GitFixture;
  let dir: string;
  let first: string;
  let feature: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    first = await repo.git(['rev-parse', 'HEAD']);
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    feature = await repo.commit('feature', { 'feature.ts': 'export {};\n' });
    await repo.git(['switch', '--quiet', '-']);
    await repo.commit('second', { 'index.ts': 'export {};\n' });
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('finds the merge base of a ref and HEAD', async () => {
    await expect(findMergeBase('feature', { cwd: repo.dir })).resolves.toBe(first);
  });

  it('finds the merge base with another ref than HEAD', async () => {
    await repo.git(['branch', 'other', feature]);

    await expect(findMergeBase('feature', { cwd: repo.dir, head: 'other' })).resolves.toBe(feature);
  });

  it('finds the merge base in a complete clone', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`);

    await expect(findMergeBase('origin/feature', { cwd: clone.dir })).resolves.toBe(first);
  });

  it('rejects with the reason missing-history for a merge base missing from a shallow clone', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });
    await clone.git(['fetch', '--quiet', '--depth=1', 'origin', 'feature:feature']);

    const rejection = await findMergeBase('feature', { cwd: clone.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'missing-history',
      message:
        'The Git refs "feature" and "HEAD" have no history in common. ' +
        'The clone is shallow, so the history may be incomplete.',
    });
    expect((rejection as Error).cause).toBeInstanceOf(GitError);
  });

  it('rejects with the reason missing-history for a ref missing from a shallow clone', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });

    await expect(findMergeBase('feature', { cwd: clone.dir })).rejects.toMatchObject({ reason: 'missing-history' });
  });

  it('rejects with the reason no-merge-base for commits without history in common', async () => {
    const orphan = await repo.git(['commit-tree', 'HEAD^{tree}', '-m', 'orphan']);

    const rejection = await findMergeBase(orphan, { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'no-merge-base',
      message: `The Git refs "${orphan}" and "HEAD" have no history in common.`,
    });
  });

  it('rejects with the reason unknown-ref for a missing ref', async () => {
    await expect(findMergeBase('missing', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
    await expect(findMergeBase('feature', { cwd: repo.dir, head: 'missing' })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('rejects with the reason no-repository outside a repository', async () => {
    await expect(findMergeBase('HEAD', { cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
  });

  it('finds the merge base in the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(findMergeBase('feature')).resolves.toBe(first);
    } finally {
      chdir(previous);
    }
  });

  it('runs Git with the environment variables of env', async () => {
    await using other = await createGitFixture({ files: { 'other.txt': 'other\n' } });
    vi.stubEnv('GIT_DIR', other.path('.git'));

    await expect(findMergeBase('feature', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
    await expect(findMergeBase('feature', { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toBe(first);
  });
});
