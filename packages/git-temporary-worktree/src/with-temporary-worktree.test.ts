import { access, chmod, mkdtemp, readdir, readFile, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { git, type GitError } from '@simbo/git-exec';
import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { GitRepositoryError } from '@simbo/git-repository';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TemporaryWorktreeError } from './temporary-worktree-error.js';
import { withTemporaryWorktree } from './with-temporary-worktree.js';

/**
 * Lists the worktrees registered in a repository.
 *
 * @param repo - The repository.
 * @returns The paths of the worktrees.
 */
async function worktrees(repo: GitFixture): Promise<string[]> {
  const output = await repo.git(['worktree', 'list', '--porcelain']);
  return output
    .split('\n')
    .filter(line => line.startsWith('worktree '))
    .map(line => line.slice('worktree '.length));
}

/**
 * Lists the temporary directories of this package.
 *
 * @returns The names of the directories.
 */
async function tempDirs(): Promise<string[]> {
  const entries = await readdir(await realpath(tmpdir()));
  return entries.filter(entry => entry.startsWith('git-temporary-worktree-'));
}

/**
 * Integration tests running against temporary Git repositories.
 * The neutral configuration of the fixture is set for the process, so that
 * results do not depend on the host.
 */
describe('withTemporaryWorktree', () => {
  let repo: GitFixture;
  let first: string;
  let second: string;
  let tempDirsBefore: string[];

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': 'first\n', 'src/index.ts': 'export {};\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    first = await repo.git(['rev-parse', 'HEAD']);
    second = await repo.commit('second', { 'README.md': 'second\n', 'lib/index.ts': 'export {};\n' });
    tempDirsBefore = await tempDirs();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
  });

  /**
   * Expects that the worktree is unregistered and its directory removed.
   */
  async function expectCleanedUp(): Promise<void> {
    expect(await worktrees(repo)).toEqual([repo.dir]);
    expect(await tempDirs()).toEqual(tempDirsBefore);
  }

  it('checks out the commit of the ref and returns the result of the callback', async () => {
    await repo.write('README.md', 'uncommitted\n');

    const result = await withTemporaryWorktree(
      'HEAD~1',
      async worktree => {
        expect(worktree.commit).toBe(first);
        expect(worktree.cwd).toBe(worktree.root);
        expect(await worktrees(repo)).toEqual([repo.dir, worktree.root]);
        await expect(access(join(worktree.root, 'lib'))).rejects.toThrow();
        return readFile(join(worktree.root, 'README.md'), 'utf8');
      },
      { cwd: repo.dir },
    );

    expect(result).toBe('first\n');
    await expect(readFile(repo.path('README.md'), 'utf8')).resolves.toBe('uncommitted\n');
    await expectCleanedUp();
  });

  it('detaches the worktree, so that a checked-out branch can be used', async () => {
    const head = await withTemporaryWorktree(
      'main',
      async worktree => git(['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: worktree.root }),
      { cwd: repo.dir },
    );

    expect(head).toBe('HEAD');
    await expectCleanedUp();
  });

  it('uses the current working directory by default', async () => {
    const previous = cwd();
    chdir(repo.path('src'));
    try {
      await expect(withTemporaryWorktree('HEAD', async worktree => worktree.commit)).resolves.toBe(second);
    } finally {
      chdir(previous);
    }
    await expectCleanedUp();
  });

  it('maps cwd and paths between the worktree and the repository', async () => {
    await withTemporaryWorktree(
      'HEAD',
      async worktree => {
        expect(worktree.cwd).toBe(join(worktree.root, 'src'));
        await expect(readFile(join(worktree.cwd, 'index.ts'), 'utf8')).resolves.toBe('export {};\n');
        expect(worktree.toOriginalPath(join(worktree.cwd, 'index.ts'))).toBe(repo.path('src/index.ts'));
        expect(worktree.toOriginalPath(worktree.root)).toBe(repo.dir);
      },
      { cwd: repo.path('src') },
    );
    await expectCleanedUp();
  });

  it('passes a cwd that does not exist at the ref', async () => {
    await withTemporaryWorktree(
      first,
      async worktree => {
        expect(worktree.cwd).toBe(join(worktree.root, 'lib'));
        await expect(access(worktree.cwd)).rejects.toThrow();
        expect(worktree.toOriginalPath(worktree.cwd)).toBe(repo.path('lib'));
      },
      { cwd: repo.path('lib') },
    );
    await expectCleanedUp();
  });

  it('keeps the symbolic links of cwd in mapped paths', async () => {
    const tempRoot = await realpath(tmpdir());
    const linkDir = await mkdtemp(join(tempRoot, 'git-temporary-worktree-test-'));
    try {
      const link = join(linkDir, 'repo');
      await symlink(repo.dir, link);

      await withTemporaryWorktree(
        'HEAD',
        async worktree => {
          expect(worktree.cwd).toBe(join(worktree.root, 'src'));
          expect(worktree.toOriginalPath(join(worktree.cwd, 'index.ts'))).toBe(join(link, 'src/index.ts'));
        },
        { cwd: join(link, 'src') },
      );
    } finally {
      await rm(linkDir, { recursive: true, force: true });
    }
    await expectCleanedUp();
  });

  it('removes the worktree and rethrows the error of the callback as it is', async () => {
    const error = new Error('from the callback');
    let root = '';

    await expect(
      withTemporaryWorktree(
        'HEAD',
        async worktree => {
          root = worktree.root;
          throw error;
        },
        { cwd: repo.dir },
      ),
    ).rejects.toBe(error);
    await expect(access(root)).rejects.toThrow();
    await expectCleanedUp();
  });

  it('keeps the error of the callback when the removal fails', async () => {
    const error = new Error('from the callback');

    await expect(
      withTemporaryWorktree(
        'HEAD',
        async worktree => {
          // Unregistering the worktree first makes `git worktree remove` fail.
          await rm(join(worktree.root, '.git'));
          await repo.git(['worktree', 'prune']);
          throw error;
        },
        { cwd: repo.dir },
      ),
    ).rejects.toBe(error);
    await expectCleanedUp();
  });

  it('does not run the hooks of the repository', async () => {
    // A failing post-checkout hook fails `git worktree add`.
    await repo.write('.git/hooks/post-checkout', '#!/bin/sh\nexit 1\n');
    await chmod(repo.path('.git/hooks/post-checkout'), 0o755);

    await expect(withTemporaryWorktree('HEAD', async worktree => worktree.commit, { cwd: repo.dir })).resolves.toBe(
      second,
    );
    await expectCleanedUp();
  });

  it('does not run the Git LFS filter and keeps pointer files', async () => {
    await repo.commit('lfs', { '.gitattributes': '*.bin filter=lfs\n', 'data.bin': 'pointer\n' });
    // A failing required filter fails the checkout, as Git LFS without network access would.
    await repo.git(['config', 'filter.lfs.smudge', 'exit 1']);
    await repo.git(['config', 'filter.lfs.process', 'exit 1']);
    await repo.git(['config', 'filter.lfs.required', 'true']);

    await expect(
      withTemporaryWorktree('HEAD', async worktree => readFile(join(worktree.root, 'data.bin'), 'utf8'), {
        cwd: repo.dir,
      }),
    ).resolves.toBe('pointer\n');
    await expectCleanedUp();
  });

  it('works from a bare repository', async () => {
    await using bare = await cloneGitFixture(repo.dir, { args: ['--bare'] });

    await expect(
      withTemporaryWorktree('HEAD', async worktree => readFile(join(worktree.cwd, 'README.md'), 'utf8'), {
        cwd: bare.dir,
      }),
    ).resolves.toBe('second\n');
    expect(await bare.git(['worktree', 'list', '--porcelain'])).toBe(`worktree ${bare.dir}\nbare`);
  });

  it('throws a TemporaryWorktreeError if Git cannot create the worktree', async () => {
    // Git cannot register a worktree when `.git/worktrees` is a file.
    await repo.write('.git/worktrees', '');
    const callback = vi.fn<() => Promise<void>>();

    const result = withTemporaryWorktree('HEAD', callback, { cwd: repo.dir });

    await expect(result).rejects.toBeInstanceOf(TemporaryWorktreeError);
    await expect(result).rejects.toMatchObject({
      name: 'TemporaryWorktreeError',
      message: 'Cannot create a temporary worktree of "HEAD".',
      commit: second,
      cause: expect.objectContaining({
        name: 'GitError',
        stderr: expect.stringContaining('could not create leading directories') as string,
      }) as GitError,
    });
    expect(callback).not.toHaveBeenCalled();
    expect(await tempDirs()).toEqual(tempDirsBefore);
  });

  it('throws a GitRepositoryError for an unknown ref', async () => {
    const callback = vi.fn<() => Promise<void>>();

    await expect(withTemporaryWorktree('missing', callback, { cwd: repo.dir })).rejects.toMatchObject({
      name: 'GitRepositoryError',
      reason: 'unknown-ref',
      message: 'Cannot resolve the Git ref "missing" to a commit.',
    });
    await expect(withTemporaryWorktree('--help', callback, { cwd: repo.dir })).rejects.toBeInstanceOf(
      GitRepositoryError,
    );
    expect(callback).not.toHaveBeenCalled();
    await expectCleanedUp();
  });

  it('throws a GitRepositoryError for a ref missing in a shallow clone', async () => {
    await using clone = await cloneGitFixture(`file://${repo.dir}`, { args: ['--depth=1'] });
    const callback = vi.fn<() => Promise<void>>();

    await expect(withTemporaryWorktree('HEAD~1', callback, { cwd: clone.dir })).rejects.toMatchObject({
      name: 'GitRepositoryError',
      reason: 'missing-history',
    });
    expect(callback).not.toHaveBeenCalled();
  });

  it('throws a GitRepositoryError outside a repository', async () => {
    const tempRoot = await realpath(tmpdir());
    const dir = await mkdtemp(join(tempRoot, 'git-temporary-worktree-test-'));
    try {
      await expect(withTemporaryWorktree('HEAD', vi.fn(), { cwd: dir })).rejects.toMatchObject({
        name: 'GitRepositoryError',
        reason: 'no-repository',
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
