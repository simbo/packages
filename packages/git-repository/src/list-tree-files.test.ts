import { mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { listTreeFiles } from './list-tree-files.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('listTreeFiles', () => {
  let repo: GitFixture;
  let dir: string;
  let first: string;

  beforeEach(async () => {
    repo = await createGitFixture({
      files: { 'README.md': '# Test\n', 'a.txt': 'a\n', 'docs/c.md': 'c\n', 'docs/deep/d.md': 'd\n' },
    });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    first = await repo.git(['rev-parse', 'HEAD']);
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('lists the files at a commit, sorted, not those of the working tree', async () => {
    await repo.git(['rm', '--quiet', 'a.txt']);
    await repo.commit('delete a', { 'b.txt': 'b\n' });
    await repo.write('untracked.txt', 'untracked\n');

    await expect(listTreeFiles('HEAD', { cwd: repo.dir })).resolves.toEqual([
      'README.md',
      'b.txt',
      'docs/c.md',
      'docs/deep/d.md',
    ]);
    await expect(listTreeFiles(first, { cwd: repo.dir })).resolves.toEqual([
      'README.md',
      'a.txt',
      'docs/c.md',
      'docs/deep/d.md',
    ]);
  });

  it('limits the result to the paths, matched literally, and a directory to everything below it', async () => {
    await repo.commit('add a wildcard name', { '*.txt': 'star\n' });

    await expect(listTreeFiles('HEAD', { cwd: repo.dir, paths: ['*.txt'] })).resolves.toEqual(['*.txt']);
    await expect(listTreeFiles('HEAD', { cwd: repo.dir, paths: ['docs', 'a.txt', 'missing'] })).resolves.toEqual([
      'a.txt',
      'docs/c.md',
      'docs/deep/d.md',
    ]);
    await expect(listTreeFiles('HEAD', { cwd: repo.dir, paths: [':(glob)*'] })).resolves.toEqual([]);
  });

  it('takes an empty path for the directory itself', async () => {
    await expect(listTreeFiles('HEAD', { cwd: repo.path('docs'), paths: [''] })).resolves.toEqual([
      'c.md',
      'deep/d.md',
    ]);
  });

  it('matches the paths literally also with environment variables that change pathspecs', async () => {
    await repo.commit('add a wildcard name', { '*.txt': 'star\n' });

    for (const name of ['GIT_GLOB_PATHSPECS', 'GIT_NOGLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS', 'GIT_LITERAL_PATHSPECS']) {
      await expect(
        listTreeFiles('HEAD', { cwd: repo.dir, env: { [name]: '1' }, paths: ['*.txt', 'A.TXT'] }),
      ).resolves.toEqual(['*.txt']);
    }
  });

  it('returns nothing for an empty list of paths, but still resolves the ref', async () => {
    await expect(listTreeFiles('HEAD', { cwd: repo.dir, paths: [] })).resolves.toEqual([]);
    await expect(listTreeFiles('missing', { cwd: repo.dir, paths: [] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('lists the files relative to a subdirectory, and only those inside it', async () => {
    await expect(listTreeFiles('HEAD', { cwd: repo.path('docs') })).resolves.toEqual(['c.md', 'deep/d.md']);
    await expect(listTreeFiles('HEAD', { cwd: repo.path('docs'), paths: ['deep'] })).resolves.toEqual(['deep/d.md']);
    await expect(listTreeFiles('HEAD', { cwd: repo.path('docs'), paths: ['../a.txt', 'c.md'] })).resolves.toEqual([
      'c.md',
    ]);
  });

  it('lists symbolic links, but not submodules', async () => {
    await using submodule = await createGitFixture({ files: { 'sub.txt': 'sub\n' } });
    await symlink('a.txt', repo.path('link.txt'));
    await repo.git([
      '-c',
      'protocol.file.allow=always',
      'submodule',
      'add',
      '--quiet',
      `file://${submodule.dir}`,
      'sub',
    ]);
    await repo.commit('add a link and a submodule');

    await expect(listTreeFiles('HEAD', { cwd: repo.dir })).resolves.toEqual([
      '.gitmodules',
      'README.md',
      'a.txt',
      'docs/c.md',
      'docs/deep/d.md',
      'link.txt',
    ]);
  });

  it('keeps leading and trailing spaces and special characters of paths', async () => {
    await repo.commit('add', { ' spaced .txt': 'x\n', 'tab\there.txt': 'x\n', 'umlaut-ä.txt': 'x\n' });

    await expect(
      listTreeFiles('HEAD', { cwd: repo.dir, paths: [' spaced .txt', 'tab\there.txt', 'umlaut-ä.txt'] }),
    ).resolves.toEqual([' spaced .txt', 'tab\there.txt', 'umlaut-ä.txt']);
  });

  it('rejects with the reason missing-history for a commit that a shallow clone did not fetch', async () => {
    await repo.commit('second', { 'b.txt': 'b\n' });
    await using shallow = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });

    await expect(listTreeFiles('HEAD', { cwd: shallow.dir, paths: ['b.txt'] })).resolves.toEqual(['b.txt']);
    await expect(listTreeFiles('HEAD~1', { cwd: shallow.dir })).rejects.toMatchObject({ reason: 'missing-history' });
  });

  it('does not read a ref that starts with a dash as an option', async () => {
    await repo.git(['update-ref', 'refs/heads/-dash', 'HEAD']);

    await expect(listTreeFiles('-dash', { cwd: repo.dir, paths: ['a.txt'] })).resolves.toEqual(['a.txt']);
    await expect(listTreeFiles('--all', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
  });

  it('rejects with the reason unknown-ref for a missing ref', async () => {
    const rejection = await listTreeFiles('missing', { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
  });

  it('rejects with a GitError for a path outside the repository', async () => {
    await expect(listTreeFiles('HEAD', { cwd: repo.dir, paths: ['../outside'] })).rejects.toBeInstanceOf(GitError);
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(listTreeFiles('HEAD', { cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(listTreeFiles('HEAD', { cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('lists in the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.path('docs'));
    try {
      await expect(listTreeFiles('HEAD')).resolves.toEqual(['c.md', 'deep/d.md']);
    } finally {
      chdir(previous);
    }
  });

  it('runs Git with the environment variables of env', async () => {
    await using other = await createGitFixture({ files: { 'other.txt': 'other\n' } });
    vi.stubEnv('GIT_DIR', other.path('.git'));

    await expect(listTreeFiles('HEAD', { cwd: repo.dir })).resolves.toEqual(['other.txt']);
    await expect(listTreeFiles('HEAD', { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toContain('a.txt');
  });
});
