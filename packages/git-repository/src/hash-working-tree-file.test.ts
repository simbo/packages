import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { hashWorkingTreeFile } from './hash-working-tree-file.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('hashWorkingTreeFile', () => {
  let repo: GitFixture;
  let dir: string;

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
    await repo.cleanup();
    await rm(dir, { recursive: true, force: true });
  });

  it('returns the blob that Git stores for the contents of the file', async () => {
    await expect(hashWorkingTreeFile('a.txt', { cwd: repo.dir })).resolves.toBe(
      await repo.git(['rev-parse', 'HEAD:a.txt']),
    );
  });

  it('hashes the working tree, also for changed and untracked files, without storing them', async () => {
    await repo.write('a.txt', 'changed\n');
    await repo.write('new.txt', 'a\n');

    const changed = await hashWorkingTreeFile('a.txt', { cwd: repo.dir });
    expect(changed).not.toBe(await repo.git(['rev-parse', 'HEAD:a.txt']));
    await expect(repo.gitSucceeds(['cat-file', '-e', changed ?? ''])).resolves.toBe(false);
    await expect(hashWorkingTreeFile('new.txt', { cwd: repo.dir })).resolves.toBe(
      await repo.git(['rev-parse', 'HEAD:a.txt']),
    );
  });

  it('applies the line ending conversion of the attributes, as git add does', async () => {
    await repo.commit('add attributes', { '.gitattributes': '*.md text eol=crlf\n' });
    await writeFile(repo.path('docs/c.md'), 'c\r\n');

    await expect(hashWorkingTreeFile('docs/c.md', { cwd: repo.dir })).resolves.toBe(
      await repo.git(['rev-parse', 'HEAD:docs/c.md']),
    );
  });

  it('takes a path relative to a subdirectory or an absolute path', async () => {
    const c = await repo.git(['rev-parse', 'HEAD:docs/c.md']);

    await expect(hashWorkingTreeFile('c.md', { cwd: repo.path('docs') })).resolves.toBe(c);
    await expect(hashWorkingTreeFile(repo.path('docs/c.md'), { cwd: repo.dir })).resolves.toBe(c);
  });

  it('does not read a path that starts with a dash as an option', async () => {
    await repo.write('-w', 'a\n');

    await expect(hashWorkingTreeFile('-w', { cwd: repo.dir })).resolves.toBe(
      await repo.git(['rev-parse', 'HEAD:a.txt']),
    );
  });

  it('returns undefined for a missing path, a directory and a symbolic link', async () => {
    await mkdir(repo.path('empty'));
    await symlink('a.txt', repo.path('link.txt'));

    await expect(hashWorkingTreeFile('missing.txt', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(hashWorkingTreeFile('a.txt/missing', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(hashWorkingTreeFile('docs', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(hashWorkingTreeFile('empty', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(hashWorkingTreeFile('link.txt', { cwd: repo.dir })).resolves.toBeUndefined();
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await writeFile(join(dir, 'a.txt'), 'a\n');

    const rejection = await hashWorkingTreeFile('a.txt', { cwd: dir }).catch((error: unknown) => error);
    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({ reason: 'no-repository' });
    await expect(hashWorkingTreeFile('a.txt', { cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('hashes in the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(hashWorkingTreeFile('a.txt')).resolves.toBe(await repo.git(['rev-parse', 'HEAD:a.txt']));
    } finally {
      chdir(previous);
    }
  });

  it('runs Git with the environment variables of env', async () => {
    const a = await repo.git(['rev-parse', 'HEAD:a.txt']);
    vi.stubEnv('GIT_DIR', join(dir, 'missing'));

    await expect(hashWorkingTreeFile('a.txt', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(hashWorkingTreeFile('a.txt', { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toBe(a);
  });
});
