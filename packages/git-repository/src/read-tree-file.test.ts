import { mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { readTreeFile } from './read-tree-file.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('readTreeFile', () => {
  let repo: GitFixture;
  let dir: string;
  let first: string;

  beforeEach(async () => {
    repo = await createGitFixture({
      files: { 'a.txt': 'a\n', '.changeset/pre.json': '{ "changesets": [] }\n', 'docs/deep/d.md': 'd\n' },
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

  it('reads a file as it is at a commit, not in the working tree or the index', async () => {
    await repo.commit('change a', { 'a.txt': 'committed\n' });
    await repo.write('a.txt', 'staged\n');
    await repo.git(['add', 'a.txt']);
    await repo.write('a.txt', 'unstaged\n');

    await expect(readTreeFile('HEAD', 'a.txt', { cwd: repo.dir })).resolves.toBe('committed\n');
    await expect(readTreeFile(first, 'a.txt', { cwd: repo.dir })).resolves.toBe('a\n');
    await expect(readTreeFile(first, '.changeset/pre.json', { cwd: repo.dir })).resolves.toBe('{ "changesets": [] }\n');
  });

  it('keeps the contents untrimmed and decodes them as UTF-8', async () => {
    await repo.commit('add', { 'text.txt': '\n  ä €\n\n', 'empty.txt': '' });

    await expect(readTreeFile('HEAD', 'text.txt', { cwd: repo.dir })).resolves.toBe('\n  ä €\n\n');
    await expect(readTreeFile('HEAD', 'empty.txt', { cwd: repo.dir })).resolves.toBe('');
  });

  it('drops a leading byte order mark, as TextDecoder does', async () => {
    await repo.commit('add', { 'bom.json': '\u{FEFF}{ "a": 1 }\n' });

    await expect(readTreeFile('HEAD', 'bom.json', { cwd: repo.dir })).resolves.toBe('{ "a": 1 }\n');
  });

  it('returns undefined for a path that does not exist at the commit', async () => {
    await repo.git(['rm', '--quiet', 'a.txt']);
    await repo.commit('delete a', { 'new.txt': 'new\n' });

    await expect(readTreeFile('HEAD', 'a.txt', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(readTreeFile(first, 'new.txt', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', 'a.txt/inside', { cwd: repo.dir })).resolves.toBeUndefined();
  });

  it('returns undefined for a directory or a submodule', async () => {
    await using submodule = await createGitFixture({ files: { 'sub.txt': 'sub\n' } });
    await repo.git([
      '-c',
      'protocol.file.allow=always',
      'submodule',
      'add',
      '--quiet',
      `file://${submodule.dir}`,
      'sub',
    ]);
    await repo.commit('add a submodule');

    await expect(readTreeFile('HEAD', 'docs', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', 'docs/', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', 'docs/deep', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', 'sub', { cwd: repo.dir })).resolves.toBeUndefined();
  });

  it('reads a symbolic link as the path it points to', async () => {
    await symlink('a.txt', repo.path('link.txt'));
    await repo.commit('add a link');

    await expect(readTreeFile('HEAD', 'link.txt', { cwd: repo.dir })).resolves.toBe('a.txt');
  });

  it('matches the path literally', async () => {
    await repo.commit('add', { '*.txt': 'star\n', ':(glob)x': 'magic\n' });

    await expect(readTreeFile('HEAD', '*.txt', { cwd: repo.dir })).resolves.toBe('star\n');
    await expect(readTreeFile('HEAD', ':(glob)x', { cwd: repo.dir })).resolves.toBe('magic\n');
    await expect(readTreeFile('HEAD', '?.txt', { cwd: repo.dir })).resolves.toBeUndefined();
  });

  it('matches the path literally also with environment variables that change pathspecs', async () => {
    await repo.commit('add', { '*.txt': 'star\n' });

    for (const name of ['GIT_GLOB_PATHSPECS', 'GIT_NOGLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS', 'GIT_LITERAL_PATHSPECS']) {
      await expect(readTreeFile('HEAD', '*.txt', { cwd: repo.dir, env: { [name]: '1' } })).resolves.toBe('star\n');
      await expect(readTreeFile('HEAD', 'A.TXT', { cwd: repo.dir, env: { [name]: '1' } })).resolves.toBeUndefined();
    }
  });

  it('returns undefined for a path that can only name a directory', async () => {
    await expect(readTreeFile('HEAD', '.', { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', '', { cwd: repo.path('docs') })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', '..', { cwd: repo.path('docs', 'deep') })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', 'deep/..', { cwd: repo.path('docs') })).resolves.toBeUndefined();
    await expect(readTreeFile('HEAD', 'deep/', { cwd: repo.path('docs') })).resolves.toBeUndefined();
  });

  it('rejects with a TypeError for an absolute path, before resolving the ref', async () => {
    await expect(readTreeFile('HEAD', repo.path('a.txt'), { cwd: repo.dir })).rejects.toBeInstanceOf(TypeError);
    await expect(readTreeFile('missing', '/a.txt', { cwd: repo.dir })).rejects.toBeInstanceOf(TypeError);
  });

  it('normalizes the path', async () => {
    await expect(readTreeFile('HEAD', './a.txt', { cwd: repo.dir })).resolves.toBe('a\n');
    await expect(readTreeFile('HEAD', 'docs//deep/./d.md', { cwd: repo.dir })).resolves.toBe('d\n');
    await expect(readTreeFile('HEAD', 'docs/x/../deep/d.md', { cwd: repo.dir })).resolves.toBe('d\n');
    await expect(readTreeFile('HEAD', '../docs/deep/d.md', { cwd: repo.path('docs') })).resolves.toBe('d\n');
    await expect(readTreeFile('HEAD', '../../a.txt', { cwd: repo.path('docs', 'deep') })).resolves.toBe('a\n');
  });

  it('reads a path relative to a subdirectory, also in a parent directory', async () => {
    await expect(readTreeFile('HEAD', 'deep/d.md', { cwd: repo.path('docs') })).resolves.toBe('d\n');
    await expect(readTreeFile('HEAD', '../a.txt', { cwd: repo.path('docs') })).resolves.toBe('a\n');
    await expect(readTreeFile('HEAD', 'a.txt', { cwd: repo.path('docs') })).resolves.toBeUndefined();
  });

  it('keeps leading and trailing spaces and special characters of paths', async () => {
    await repo.commit('add', { ' spaced .txt': 'spaced\n', 'tab\there "ä".txt': 'special\n' });

    await expect(readTreeFile('HEAD', ' spaced .txt', { cwd: repo.dir })).resolves.toBe('spaced\n');
    await expect(readTreeFile('HEAD', 'tab\there "ä".txt', { cwd: repo.dir })).resolves.toBe('special\n');
    await expect(readTreeFile('HEAD', 'spaced .txt', { cwd: repo.dir })).resolves.toBeUndefined();
  });

  it('reads at a commit that a shallow clone fetched, and rejects with missing-history for others', async () => {
    await repo.commit('second', { 'a.txt': 'second\n' });
    await using shallow = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });

    await expect(readTreeFile('HEAD', 'a.txt', { cwd: shallow.dir })).resolves.toBe('second\n');
    await expect(readTreeFile('HEAD~1', 'a.txt', { cwd: shallow.dir })).rejects.toMatchObject({
      reason: 'missing-history',
    });
  });

  it('does not read a ref that starts with a dash as an option', async () => {
    await repo.git(['update-ref', 'refs/heads/-dash', 'HEAD']);

    await expect(readTreeFile('-dash', 'a.txt', { cwd: repo.dir })).resolves.toBe('a\n');
    await expect(readTreeFile('--all', 'a.txt', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
  });

  it('rejects with the reason unknown-ref for a missing ref or one that is no commit', async () => {
    const rejection = await readTreeFile('missing', 'a.txt', { cwd: repo.dir }).catch((error: unknown) => error);
    const blob = await repo.git(['rev-parse', 'HEAD:a.txt']);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
    await expect(readTreeFile(blob, 'a.txt', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
  });

  it('rejects with a GitError for a path outside the repository', async () => {
    await expect(readTreeFile('HEAD', '../outside', { cwd: repo.dir })).rejects.toBeInstanceOf(GitError);
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(readTreeFile('HEAD', 'a.txt', { cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(readTreeFile('HEAD', 'a.txt', { cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('reads relative to the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.path('docs'));
    try {
      await expect(readTreeFile('HEAD', 'deep/d.md')).resolves.toBe('d\n');
    } finally {
      chdir(previous);
    }
  });

  it('runs Git with the environment variables of env', async () => {
    await using other = await createGitFixture({ files: { 'a.txt': 'other\n' } });
    vi.stubEnv('GIT_DIR', other.path('.git'));

    await expect(readTreeFile('HEAD', 'a.txt', { cwd: repo.dir })).resolves.toBe('other\n');
    await expect(readTreeFile('HEAD', 'a.txt', { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toBe('a\n');
  });
});
