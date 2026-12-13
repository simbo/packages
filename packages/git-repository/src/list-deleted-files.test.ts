import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listDeletedFiles } from './list-deleted-files.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host. The selection of deletions is shared with
 * `listDeletedPaths()` and tested there.
 */
describe('listDeletedFiles', () => {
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

  /**
   * Returns the blob of a path at a revision.
   *
   * @param revision - The revision.
   * @param path - The path relative to the repository root.
   * @returns The object name of the blob.
   */
  async function blob(revision: string, path: string): Promise<string> {
    return repo.git(['rev-parse', `${revision}:${path}`]);
  }

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'a.txt': 'a\n', 'b.txt': 'b\n', 'docs/c.md': 'c\n' } });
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

  it('lists each deleted path with the blob it had before the deletion', async () => {
    const [a, c] = await Promise.all([blob('HEAD', 'a.txt'), blob('HEAD', 'docs/c.md')]);
    await deleteAndCommit('delete a and c', 'a.txt', 'docs/c.md');

    await expect(listDeletedFiles({ cwd: repo.dir, include: ['HEAD'] })).resolves.toEqual([
      { path: 'a.txt', object: a },
      { path: 'docs/c.md', object: c },
    ]);
  });

  it('lists every deleted version of a path once', async () => {
    const first = await blob('HEAD', 'a.txt');
    await deleteAndCommit('delete a', 'a.txt');
    await repo.commit('add a with other contents', { 'a.txt': 'other\n' });
    const second = await blob('HEAD', 'a.txt');
    await deleteAndCommit('delete a again', 'a.txt');
    await repo.commit('add a with the first contents', { 'a.txt': 'a\n' });
    await deleteAndCommit('delete a a third time', 'a.txt');

    await expect(listDeletedFiles({ cwd: repo.dir, include: ['HEAD'], paths: ['a.txt'] })).resolves.toEqual(
      [
        { path: 'a.txt', object: first },
        { path: 'a.txt', object: second },
      ].toSorted((x, y) => x.object.localeCompare(y.object)),
    );
  });

  it('lists the blob of a path that a merge dropped', async () => {
    await repo.git(['switch', '--quiet', '--create', 'side']);
    await repo.commit('side', { 'side.txt': 'side\n' });
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('add', { 'dropped.md': 'dropped\n' });
    const dropped = await blob('HEAD', 'dropped.md');
    await repo.git(['merge', '--quiet', '--no-commit', 'side']);
    await deleteAndCommit('merge side and drop a path', 'dropped.md');

    await expect(listDeletedFiles({ cwd: repo.dir, include: ['main'], paths: ['dropped.md'] })).resolves.toEqual([
      { path: 'dropped.md', object: dropped },
    ]);
  });

  it('lists the paths relative to a subdirectory and keeps special characters', async () => {
    await repo.commit('add', { 'docs/ spaced ä.md': 'x\n' });
    const spaced = await blob('HEAD', 'docs/ spaced ä.md');
    await deleteAndCommit('delete', 'a.txt', 'docs/ spaced ä.md');

    await expect(listDeletedFiles({ cwd: repo.path('docs'), include: ['HEAD'] })).resolves.toEqual([
      { path: ' spaced ä.md', object: spaced },
    ]);
  });

  it('leaves out deleted submodules', async () => {
    await using submodule = await createGitFixture({ files: { 'sub.txt': 'sub\n' } });
    await repo.git(['-c', 'protocol.file.allow=always', 'submodule', 'add', '--quiet', submodule.dir, 'sub']);
    await repo.commit('add submodule');
    await deleteAndCommit('delete submodule and b', 'sub', 'b.txt');

    await expect(listDeletedFiles({ cwd: repo.dir, include: ['HEAD'], paths: ['sub', 'b.txt'] })).resolves.toEqual([
      { path: 'b.txt', object: await blob('HEAD~1', 'b.txt') },
    ]);
  });

  it('returns nothing for an empty list of paths and rejects for a missing revision', async () => {
    await expect(listDeletedFiles({ cwd: repo.dir, include: ['HEAD'], paths: [] })).resolves.toEqual([]);
    await expect(listDeletedFiles({ cwd: repo.dir, include: ['missing'] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('rejects with the reason no-repository outside a repository', async () => {
    await expect(listDeletedFiles({ cwd: dir, include: ['HEAD'] })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });
});
