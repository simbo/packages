import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { listDeletedPaths } from './list-deleted-paths.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('listDeletedPaths', () => {
  let repo: GitFixture;
  let dir: string;

  /**
   * Deletes paths and commits the deletion.
   *
   * @param message - The commit message.
   * @param paths - The paths relative to the repository root.
   * @returns The hash of the new commit.
   */
  async function deleteAndCommit(message: string, ...paths: string[]): Promise<string> {
    await repo.git(['rm', '--quiet', '-r', '--', ...paths.map(path => `:(literal)${path}`)]);
    return repo.commit(message);
  }

  beforeEach(async () => {
    repo = await createGitFixture({
      files: { 'README.md': '# Test\n', 'a.txt': 'a\n', 'b.txt': 'b\n', 'docs/c.md': 'c\n', 'docs/d.md': 'd\n' },
    });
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

  it('lists the paths deleted in the history of the included revisions, each once and sorted', async () => {
    await deleteAndCommit('delete b and c', 'b.txt', 'docs/c.md');
    await repo.commit('add b again', { 'b.txt': 'b\n' });
    await deleteAndCommit('delete b again', 'b.txt');
    await deleteAndCommit('delete a', 'a.txt');

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'] })).resolves.toEqual([
      'a.txt',
      'b.txt',
      'docs/c.md',
    ]);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD~3'] })).resolves.toEqual(['b.txt', 'docs/c.md']);
  });

  it('still lists a path that was deleted and added again', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    await repo.commit('add a again', { 'a.txt': 'a\n' });

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: ['a.txt'] })).resolves.toEqual(['a.txt']);
  });

  it('limits the result to the paths, matched literally, and a directory to everything below it', async () => {
    await repo.commit('add a wildcard name', { '*.txt': 'star\n' });
    await deleteAndCommit('delete all', '*.txt', 'a.txt', 'docs');

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: ['*.txt'] })).resolves.toEqual(['*.txt']);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: ['docs', 'b.txt'] })).resolves.toEqual([
      'docs/c.md',
      'docs/d.md',
    ]);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: [':(glob)*'] })).resolves.toEqual([]);
  });

  it('matches the paths literally also with environment variables that change pathspecs', async () => {
    await repo.commit('add a wildcard name', { '*.txt': 'star\n' });
    await deleteAndCommit('delete all', '*.txt', 'a.txt');

    for (const name of ['GIT_GLOB_PATHSPECS', 'GIT_NOGLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS', 'GIT_LITERAL_PATHSPECS']) {
      await expect(
        listDeletedPaths({ cwd: repo.dir, env: { [name]: '1' }, include: ['HEAD'], paths: ['*.txt', 'A.TXT'] }),
      ).resolves.toEqual(['*.txt']);
    }
  });

  it('lists the paths of every included revision', async () => {
    await repo.git(['switch', '--quiet', '--create', 'other']);
    await deleteAndCommit('delete a', 'a.txt');
    await repo.git(['switch', '--quiet', 'main']);
    await deleteAndCommit('delete b', 'b.txt');

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['main', 'other', 'main'] })).resolves.toEqual([
      'a.txt',
      'b.txt',
    ]);
  });

  it('leaves out the deletions in the history of the excluded revisions', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    await repo.git(['tag', 'v1.0.0']);
    await deleteAndCommit('delete b', 'b.txt');

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], exclude: ['v1.0.0'] })).resolves.toEqual([
      'b.txt',
    ]);
  });

  it('leaves out the deletions on remote-tracking branches', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    await using clone = await cloneGitFixture(`file://${repo.dir}`);
    await clone.git(['rm', '--quiet', 'b.txt']);
    await clone.commit('delete b');

    await expect(listDeletedPaths({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: true })).resolves.toEqual(
      ['b.txt'],
    );
    await expect(
      listDeletedPaths({ cwd: clone.dir, include: ['HEAD'], excludeRemoteBranches: { except: ['main'] } }),
    ).resolves.toEqual(['a.txt', 'b.txt']);
  });

  it('lists a deletion on a branch that a squash merge of a stacked branch did not undo', async () => {
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('first feature', { 'released.md': 'released\n' });
    await repo.commit('second feature', { 'new.md': 'new\n' });
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('squash merge of the first feature', { 'released.md': 'released\n' });
    await deleteAndCommit('release', 'released.md');

    await expect(
      listDeletedPaths({ cwd: repo.dir, include: ['main'], paths: ['new.md', 'released.md'] }),
    ).resolves.toEqual(['released.md']);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['feature'], paths: ['released.md'] })).resolves.toEqual(
      [],
    );
  });

  it('lists a deletion behind a merge that brought the path back', async () => {
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { 'released.md': 'released\n' });
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('squash merge', { 'released.md': 'released\n' });
    await deleteAndCommit('release', 'released.md');
    await repo.git(['switch', '--quiet', 'feature']);
    await repo.git(['merge', '--quiet', '--no-edit', 'main']);

    await expect(repo.gitSucceeds(['cat-file', '-e', 'HEAD:released.md'])).resolves.toBe(true);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: ['released.md'] })).resolves.toEqual([
      'released.md',
    ]);
  });

  it('lists a path that a merge dropped', async () => {
    await repo.git(['switch', '--quiet', '--create', 'side']);
    await repo.commit('side', { 'side.txt': 'side\n' });
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('add', { 'dropped.md': 'dropped\n' });
    await repo.git(['merge', '--quiet', '--no-commit', 'side']);
    await deleteAndCommit('merge side and drop a path', 'dropped.md');

    await expect(repo.git(['log', '--format=%s', '--diff-filter=D', '--', 'dropped.md'])).resolves.toBe('');
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['main'], paths: ['dropped.md'] })).resolves.toEqual([
      'dropped.md',
    ]);
  });

  it('counts a rename as a deletion, also with log.follow and diff.renames configured', async () => {
    await repo.git(['config', 'log.follow', 'true']);
    await repo.git(['config', 'diff.renames', 'copies']);
    await repo.git(['mv', 'a.txt', 'renamed.txt']);
    await repo.commit('rename a');

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: ['a.txt'] })).resolves.toEqual(['a.txt']);
  });

  it('ignores log.showSignature, whose output would mix with the paths', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    const unsigned = await repo.git(['cat-file', 'commit', 'HEAD']);
    const signed = unsigned.replace(
      /^(committer .*)$/mu,
      '$1\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n fake\n -----END PGP SIGNATURE-----',
    );
    const signedFile = join(dir, 'signed-commit');
    await writeFile(signedFile, `${signed}\n`);
    const commit = await repo.git(['hash-object', '-t', 'commit', '-w', signedFile]);
    await repo.git(['update-ref', 'refs/heads/main', commit]);
    const gpg = join(dir, 'gpg');
    await writeFile(gpg, '#!/bin/sh\necho "signature output" >&2\nexit 1\n', { mode: 0o755 });
    await repo.git(['config', 'gpg.program', gpg]);
    await repo.git(['config', 'log.showSignature', 'true']);

    await expect(repo.git(['log', '-1', '--format='])).resolves.toContain('signature output');
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'] })).resolves.toEqual(['a.txt']);
  });

  it('lists the paths relative to a subdirectory, and only those inside it', async () => {
    await deleteAndCommit('delete', 'a.txt', 'docs/c.md');

    await expect(listDeletedPaths({ cwd: repo.path('docs'), include: ['HEAD'] })).resolves.toEqual(['c.md']);
    await expect(
      listDeletedPaths({ cwd: repo.path('docs'), include: ['HEAD'], paths: ['../a.txt', 'c.md'] }),
    ).resolves.toEqual(['c.md']);
  });

  it('keeps leading and trailing spaces and special characters of paths', async () => {
    await repo.commit('add', { ' spaced .txt': 'x\n', 'tab\there.txt': 'x\n', 'umlaut-ä.txt': 'x\n' });
    await deleteAndCommit('delete', ' spaced .txt', 'tab\there.txt', 'umlaut-ä.txt');

    await expect(
      listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: [' spaced .txt', 'tab\there.txt', 'umlaut-ä.txt'] }),
    ).resolves.toEqual([' spaced .txt', 'tab\there.txt', 'umlaut-ä.txt']);
  });

  it('misses the deletions of the oldest commits that a shallow clone fetched and of those it did not fetch', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    await deleteAndCommit('delete b', 'b.txt');
    await deleteAndCommit('delete c', 'docs/c.md');
    await using shallow = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=2'] });

    await expect(listDeletedPaths({ cwd: shallow.dir, include: ['HEAD'] })).resolves.toEqual(['docs/c.md']);
    await expect(listDeletedPaths({ cwd: shallow.dir, include: ['HEAD~2'] })).rejects.toMatchObject({
      reason: 'missing-history',
    });
  });

  it('returns nothing for an empty list of paths, but still resolves the revisions', async () => {
    await deleteAndCommit('delete a', 'a.txt');

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: [] })).resolves.toEqual([]);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['missing'], paths: [] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('does not read a revision that starts with a dash as an option', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    await repo.git(['update-ref', 'refs/heads/-dash', 'HEAD']);

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['-dash'] })).resolves.toEqual(['a.txt']);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['--all'] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('rejects with the reason unknown-ref for a missing revision', async () => {
    const rejection = await listDeletedPaths({ cwd: repo.dir, include: ['missing'] }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
  });

  it('throws a TypeError for a selection without included revisions', async () => {
    await expect(listDeletedPaths({ cwd: repo.dir, include: [] })).rejects.toThrow(TypeError);
  });

  it('rejects with a GitError for a path outside the repository', async () => {
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], paths: ['../outside'] })).rejects.toBeInstanceOf(
      GitError,
    );
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(listDeletedPaths({ cwd: dir, include: ['HEAD'] })).rejects.toMatchObject({
      reason: 'no-repository',
    });
    await expect(listDeletedPaths({ cwd: join(dir, 'missing'), include: ['HEAD'] })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('lists in the current working directory by default', async () => {
    await deleteAndCommit('delete a', 'a.txt');
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(listDeletedPaths({ include: ['HEAD'] })).resolves.toEqual(['a.txt']);
    } finally {
      chdir(previous);
    }
  });

  it('runs Git with the environment variables of env', async () => {
    await using other = await createGitFixture({ files: { 'other.txt': 'other\n' } });
    await deleteAndCommit('delete a', 'a.txt');
    vi.stubEnv('GIT_DIR', other.path('.git'));

    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'] })).resolves.toEqual([]);
    await expect(listDeletedPaths({ cwd: repo.dir, include: ['HEAD'], env: { GIT_DIR: undefined } })).resolves.toEqual([
      'a.txt',
    ]);
  });
});
