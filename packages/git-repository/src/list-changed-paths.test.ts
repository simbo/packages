import { copyFile, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitRepositoryError } from './git-repository-error.js';
import { listChangedPaths } from './list-changed-paths.js';

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('listChangedPaths', () => {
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

  it('returns nothing for a working tree that matches the commit', async () => {
    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual([]);
  });

  it('lists committed, staged and unstaged changes since the commit, sorted, but not untracked files', async () => {
    await repo.commit('change a', { 'a.txt': 'changed\n' });
    await repo.write('docs/c.md', 'unstaged\n');
    await repo.write('staged.txt', 'staged\n');
    await repo.git(['add', 'staged.txt']);
    await repo.write('intent.txt', 'intent\n');
    await repo.git(['add', '--intent-to-add', 'intent.txt']);
    await repo.git(['rm', '--quiet', 'README.md']);
    await repo.write('untracked.txt', 'untracked\n');

    await expect(listChangedPaths(first, { cwd: repo.dir })).resolves.toEqual([
      'README.md',
      'a.txt',
      'docs/c.md',
      'intent.txt',
      'staged.txt',
    ]);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual([
      'README.md',
      'docs/c.md',
      'intent.txt',
      'staged.txt',
    ]);
  });

  it('counts a file deleted only in the working tree, and leaves deleted paths out with excludeDeleted', async () => {
    await rm(repo.path('a.txt'));
    await repo.git(['rm', '--quiet', 'docs/c.md']);
    await repo.write('docs/deep/d.md', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual([
      'a.txt',
      'docs/c.md',
      'docs/deep/d.md',
    ]);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, excludeDeleted: true })).resolves.toEqual([
      'docs/deep/d.md',
    ]);
  });

  it('lists a rename as the old and the new path, whatever diff.renames says', async () => {
    await repo.git(['config', 'diff.renames', 'true']);
    await repo.git(['mv', 'docs/deep/d.md', 'docs/moved.md']);

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual(['docs/deep/d.md', 'docs/moved.md']);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, excludeDeleted: true })).resolves.toEqual(['docs/moved.md']);
  });

  it('sorts the paths by their bytes, whatever diff.orderFile says', async () => {
    await repo.write('order.txt', 'docs/*\na.txt\n');
    await repo.git(['config', 'diff.orderFile', repo.path('order.txt')]);
    await repo.write('a.txt', 'changed\n');
    await repo.write('docs/c.md', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual(['a.txt', 'docs/c.md']);
  });

  it('limits the result to the paths, matched literally, and a directory to everything below it', async () => {
    await repo.commit('add a wildcard name', { '*.txt': 'star\n' });
    await repo.write('*.txt', 'changed\n');
    await repo.write('a.txt', 'changed\n');
    await repo.write('docs/c.md', 'changed\n');
    await repo.write('docs/deep/d.md', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.dir, paths: ['*.txt'] })).resolves.toEqual(['*.txt']);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, paths: ['docs/deep', 'missing'] })).resolves.toEqual([
      'docs/deep/d.md',
    ]);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, paths: [':(glob)*'] })).resolves.toEqual([]);
  });

  it('returns nothing for an empty list of paths, but still resolves the ref', async () => {
    await repo.write('a.txt', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.dir, paths: [] })).resolves.toEqual([]);
    await expect(listChangedPaths('missing', { cwd: repo.dir, paths: [] })).rejects.toMatchObject({
      reason: 'unknown-ref',
    });
  });

  it('lists the paths relative to a subdirectory, and only those inside it', async () => {
    await repo.write('a.txt', 'changed\n');
    await repo.write('docs/c.md', 'changed\n');
    await repo.write('docs/deep/d.md', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.path('docs') })).resolves.toEqual(['c.md', 'deep/d.md']);
    await expect(listChangedPaths('HEAD', { cwd: repo.path('docs'), paths: ['../a.txt', 'c.md'] })).resolves.toEqual([
      'c.md',
    ]);
  });

  it('matches the paths literally also with environment variables that change pathspecs', async () => {
    await repo.commit('add a wildcard name', { '*.txt': 'star\n' });
    await repo.write('*.txt', 'changed\n');
    await repo.write('a.txt', 'changed\n');

    for (const name of ['GIT_GLOB_PATHSPECS', 'GIT_NOGLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS', 'GIT_LITERAL_PATHSPECS']) {
      await expect(
        listChangedPaths('HEAD', { cwd: repo.dir, env: { [name]: '1' }, paths: ['*.txt', 'A.TXT'] }),
      ).resolves.toEqual(['*.txt']);
    }
  });

  it('lists a submodule whose commit or working tree changed, unless diff.ignoreSubmodules says otherwise', async () => {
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
    await repo.write('sub/sub.txt', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual(['sub']);
    await expect(listChangedPaths(first, { cwd: repo.dir })).resolves.toEqual(['.gitmodules', 'sub']);

    await repo.git(['config', 'diff.ignoreSubmodules', 'dirty']);

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual([]);
  });

  it('keeps leading and trailing spaces and special characters of paths', async () => {
    await repo.commit('add', {
      ' spaced .txt': 'x\n',
      'tab\there.txt': 'x\n',
      'umlaut-ä.txt': 'x\n',
      'quote".txt': 'x\n',
    });
    await repo.write(' spaced .txt', 'changed\n');
    await repo.write('tab\there.txt', 'changed\n');
    await repo.write('umlaut-ä.txt', 'changed\n');
    await repo.write('quote".txt', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual([
      ' spaced .txt',
      'quote".txt',
      'tab\there.txt',
      'umlaut-ä.txt',
    ]);
  });

  it('compares with a commit that a shallow clone fetched, and rejects with missing-history for others', async () => {
    await repo.commit('second', { 'b.txt': 'b\n' });
    await using shallow = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });
    await shallow.write('b.txt', 'changed\n');

    await expect(listChangedPaths('HEAD', { cwd: shallow.dir })).resolves.toEqual(['b.txt']);
    await expect(listChangedPaths('HEAD~1', { cwd: shallow.dir })).rejects.toMatchObject({
      reason: 'missing-history',
    });
  });

  it('does not read a ref that starts with a dash as an option', async () => {
    await repo.git(['update-ref', 'refs/heads/-dash', 'HEAD']);
    await repo.write('a.txt', 'changed\n');

    await expect(listChangedPaths('-dash', { cwd: repo.dir })).resolves.toEqual(['a.txt']);
    await expect(listChangedPaths('--cached', { cwd: repo.dir })).rejects.toMatchObject({ reason: 'unknown-ref' });
  });

  it('rejects with the reason unknown-ref for a missing ref', async () => {
    const rejection = await listChangedPaths('missing', { cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitRepositoryError);
    expect(rejection).toMatchObject({
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
  });

  it('rejects with a GitError for a path outside the repository', async () => {
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, paths: ['../outside'] })).rejects.toBeInstanceOf(GitError);
  });

  it('rejects with the reason no-repository outside a repository and for a missing directory', async () => {
    await expect(listChangedPaths('HEAD', { cwd: dir })).rejects.toMatchObject({ reason: 'no-repository' });
    await expect(listChangedPaths('HEAD', { cwd: join(dir, 'missing') })).rejects.toMatchObject({
      reason: 'no-repository',
    });
  });

  it('lists in the current working directory by default', async () => {
    await repo.write('a.txt', 'changed\n');
    await repo.write('docs/c.md', 'changed\n');
    const previous = cwd();
    chdir(repo.path('docs'));
    try {
      await expect(listChangedPaths('HEAD')).resolves.toEqual(['c.md']);
    } finally {
      chdir(previous);
    }
  });

  it('runs Git with the environment variables of env, such as another index', async () => {
    await repo.write('staged.txt', 'staged\n');
    const index = join(dir, 'index');
    await copyFile(repo.path('.git', 'index'), index);
    // As in a hook of `git commit`, the index that Git sets lists a file the index of the repository does not.
    vi.stubEnv('GIT_INDEX_FILE', index);
    await repo.git(['add', 'staged.txt']);

    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual(['staged.txt']);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, env: { GIT_INDEX_FILE: undefined } })).resolves.toEqual([]);
  });

  it('runs Git with the environment variables of env, such as GIT_DIR', async () => {
    await using other = await createGitFixture({ files: { 'other.txt': 'other\n' } });
    await repo.write('a.txt', 'changed\n');
    vi.stubEnv('GIT_DIR', other.path('.git'));

    // With GIT_DIR, Git takes the current directory as the working tree of the other repository.
    await expect(listChangedPaths('HEAD', { cwd: repo.dir })).resolves.toEqual(['other.txt']);
    await expect(listChangedPaths('HEAD', { cwd: repo.dir, env: { GIT_DIR: undefined } })).resolves.toEqual(['a.txt']);
  });
});
