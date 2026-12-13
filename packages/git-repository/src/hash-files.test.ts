import { chmod, mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process, { chdir, cwd } from 'node:process';

import { getPathType } from '@simbo/accessible';
import { git, GitError } from '@simbo/git-exec';
import { createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { hashFiles } from './hash-files.js';

vi.mock(import('@simbo/accessible'), async importOriginal => {
  const actual = await importOriginal();
  return { ...actual, getPathType: vi.fn(actual.getPathType) };
});

const isWindows = process.platform === 'win32';
const isRoot = process.getuid?.() === 0;

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('hashFiles', () => {
  let repo: GitFixture;
  let dir: string;

  /**
   * Returns the blob of a path at `HEAD`.
   *
   * @param path - The path relative to the repository root.
   * @returns The object name of the blob.
   */
  async function blob(path: string): Promise<string> {
    return repo.git(['rev-parse', `HEAD:${path}`]);
  }

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'a.txt': 'a\n', 'docs/c.md': 'c\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    const tempDir = await mkdtemp(join(tmpdir(), 'git-repository-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.mocked(getPathType).mockClear();
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  describe('in the working tree', () => {
    it('returns the blobs that Git stores for the files, in the order of the paths', async () => {
      await expect(hashFiles(['docs/c.md', 'missing.txt', 'a.txt'], { cwd: repo.dir })).resolves.toEqual([
        await blob('docs/c.md'),
        undefined,
        await blob('a.txt'),
      ]);
    });

    it('hashes changed and untracked files without storing them', async () => {
      await repo.write('a.txt', 'changed\n');
      await repo.write('new.txt', 'a\n');

      const [changed, untracked] = await hashFiles(['a.txt', 'new.txt'], { cwd: repo.dir });
      expect(changed).not.toBe(await blob('a.txt'));
      await expect(repo.gitSucceeds(['cat-file', '-e', changed ?? ''])).resolves.toBe(false);
      expect(untracked).toBe(await blob('a.txt'));
    });

    it('applies the line ending conversion of the attributes, as git add does', async () => {
      await repo.commit('add attributes', { '.gitattributes': '*.md text eol=crlf\n' });
      await writeFile(repo.path('docs/c.md'), 'c\r\n');

      await expect(hashFiles(['docs/c.md'], { cwd: repo.dir })).resolves.toEqual([await blob('docs/c.md')]);
    });

    it('hashes a symbolic link as Git stores it', async () => {
      await symlink('a.txt', repo.path('link.txt'));
      await repo.git(['add', 'link.txt']);
      await repo.commit('add link');

      await expect(hashFiles(['link.txt'], { cwd: repo.dir })).resolves.toEqual([await blob('link.txt')]);
    });

    it('hashes a symbolic link in a SHA-256 repository', async () => {
      const sha256 = join(dir, 'sha256');
      await git(['init', '--quiet', '--object-format=sha256', sha256]);
      await writeFile(join(sha256, 'a.txt'), 'a\n');
      await symlink('a.txt', join(sha256, 'link.txt'));
      await git(['add', 'a.txt', 'link.txt'], { cwd: sha256 });
      await git(['commit', '--quiet', '--message', 'initial'], { cwd: sha256 });

      await expect(hashFiles(['link.txt', 'a.txt'], { cwd: sha256 })).resolves.toEqual([
        await git(['rev-parse', 'HEAD:link.txt'], { cwd: sha256 }),
        await git(['rev-parse', 'HEAD:a.txt'], { cwd: sha256 }),
      ]);
    });

    it('takes paths relative to a subdirectory or absolute, and does not read a dash as an option', async () => {
      const c = await blob('docs/c.md');
      await repo.write('-w', 'a\n');

      await expect(hashFiles(['c.md', repo.path('docs/c.md')], { cwd: repo.path('docs') })).resolves.toEqual([c, c]);
      await expect(hashFiles(['-w'], { cwd: repo.dir })).resolves.toEqual([await blob('a.txt')]);
    });

    it('returns undefined for missing paths and directories', async () => {
      await mkdir(repo.path('empty'));

      await expect(hashFiles(['missing.txt', 'a.txt/missing', 'docs', 'empty'], { cwd: repo.dir })).resolves.toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
    });

    it('counts a file as missing that disappears before Git reads it', async () => {
      vi.mocked(getPathType).mockResolvedValueOnce('file');

      await expect(hashFiles(['vanished.txt', 'a.txt'], { cwd: repo.dir })).resolves.toEqual([
        undefined,
        await blob('a.txt'),
      ]);
    });

    it.skipIf(isWindows || isRoot)('rejects with a GitError for a file that Git cannot read', async () => {
      await chmod(repo.path('a.txt'), 0o000);

      await expect(hashFiles(['a.txt'], { cwd: repo.dir })).rejects.toBeInstanceOf(GitError);
    });

    it('rejects with the GitError if the types cannot be checked again', async () => {
      vi.mocked(getPathType)
        .mockResolvedValueOnce('file')
        .mockResolvedValueOnce('file')
        .mockRejectedValueOnce(new Error('EACCES'));

      await expect(hashFiles(['vanished.txt', 'a.txt'], { cwd: repo.dir })).rejects.toBeInstanceOf(GitError);
    });

    it('tries only once more when paths keep vanishing', async () => {
      vi.mocked(getPathType)
        .mockResolvedValueOnce('file')
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce('file');

      await expect(hashFiles(['vanished.txt'], { cwd: repo.dir })).rejects.toBeInstanceOf(GitError);
      expect(getPathType).toHaveBeenCalledTimes(3);
    });

    it('returns nothing for no paths, but still checks the repository', async () => {
      await expect(hashFiles([], { cwd: repo.dir })).resolves.toEqual([]);
      await expect(hashFiles([], { cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
    });

    it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
      await writeFile(join(dir, 'a.txt'), 'a\n');

      const rejection = await hashFiles(['a.txt'], { cwd: dir }).catch((error: unknown) => error);
      expect(rejection).toBeInstanceOf(GitRepositoryError);
      expect(rejection).toMatchObject({ reason: 'no-repository' });
      await expect(hashFiles(['a.txt'], { cwd: join(dir, 'missing') })).rejects.toMatchObject({
        reason: 'no-repository',
      });
    });

    it('hashes in the current working directory by default', async () => {
      const a = await blob('a.txt');
      const previous = cwd();
      chdir(repo.dir);
      try {
        await expect(hashFiles(['a.txt'])).resolves.toEqual([a]);
      } finally {
        chdir(previous);
      }
    });

    it('runs Git with the environment variables of env', async () => {
      const a = await blob('a.txt');
      vi.stubEnv('GIT_DIR', join(dir, 'missing'));

      await expect(hashFiles(['a.txt'], { cwd: repo.dir })).rejects.toMatchObject({ reason: 'no-repository' });
      await expect(hashFiles(['a.txt'], { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toEqual([a]);
    });
  });

  describe('at a ref', () => {
    it('returns the blobs at the commit, not in the working tree', async () => {
      const first = await repo.git(['rev-parse', 'HEAD']);
      const a = await blob('a.txt');
      await repo.commit('change a', { 'a.txt': 'changed\n' });
      await repo.write('a.txt', 'unstaged\n');

      await expect(hashFiles(['a.txt', 'missing.txt', 'docs/c.md'], { cwd: repo.dir, ref: first })).resolves.toEqual([
        a,
        undefined,
        await blob('docs/c.md'),
      ]);
    });

    it('normalizes paths relative to a subdirectory and matches them literally', async () => {
      await repo.commit('add', { '*.md': 'star\n', 'docs/d.md': 'd\n' });
      const c = await blob('docs/c.md');

      await expect(
        hashFiles(['./c.md', '../docs//c.md', '../*.md', '*.md'], { cwd: repo.path('docs'), ref: 'HEAD' }),
      ).resolves.toEqual([c, c, await blob('*.md'), undefined]);
    });

    it('returns undefined for directories and submodules, and the blob of a symbolic link', async () => {
      await using submodule = await createGitFixture({ files: { 'sub.txt': 'sub\n' } });
      await repo.git(['-c', 'protocol.file.allow=always', 'submodule', 'add', '--quiet', submodule.dir, 'sub']);
      await symlink('a.txt', repo.path('link.txt'));
      await repo.git(['add', 'link.txt']);
      await repo.commit('add submodule and link');

      await expect(
        hashFiles(['docs', 'docs/', '.', '..', 'sub', 'link.txt'], { cwd: repo.dir, ref: 'HEAD' }),
      ).resolves.toEqual([undefined, undefined, undefined, undefined, undefined, await blob('link.txt')]);
    });

    it('rejects with a GitError for a path outside the repository', async () => {
      await expect(hashFiles(['a.txt', '../outside.md'], { cwd: repo.dir, ref: 'HEAD' })).rejects.toBeInstanceOf(
        GitError,
      );
    });

    it('throws a TypeError for an absolute path', async () => {
      await expect(hashFiles([repo.path('a.txt')], { cwd: repo.dir, ref: 'HEAD' })).rejects.toThrow(TypeError);
    });

    it('rejects with the reason unknown-ref for a missing ref', async () => {
      await expect(hashFiles(['a.txt'], { cwd: repo.dir, ref: 'missing' })).rejects.toMatchObject({
        reason: 'unknown-ref',
      });
    });
  });
});
