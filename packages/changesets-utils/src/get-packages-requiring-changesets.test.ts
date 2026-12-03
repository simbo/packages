import { cloneGitFixture, type GitFixture, type GitFixtureFiles } from '@simbo/git-fixture';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRepository, monorepoFiles, singlePackageFiles } from '../tests/repository.js';

import { InvalidChangesetsError, MissingHistoryError } from './errors.js';
import { getPackagesRequiringChangesets } from './get-packages-requiring-changesets.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

/**
 * Creates a repository and a branch `feature` with changes since `main`.
 *
 * @param files - The files of the initial commit on `main`.
 * @param changes - The files that the branch commits.
 * @returns The fixture, on the branch.
 */
async function createBranch(files: GitFixtureFiles, changes: GitFixtureFiles): Promise<GitFixture> {
  const repo = await createRepository(files);
  await repo.git(['switch', '--quiet', '--create', 'feature']);
  await repo.commit('feature', changes);
  return repo;
}

describe('getPackagesRequiringChangesets()', () => {
  it('returns the changed packages with their files', async () => {
    await using repo = await createBranch(monorepoFiles(), {
      'packages/a/index.js': 'export const a = 2;\n',
      'packages/a/src/new.js': 'export const added = 1;\n',
      'packages/b/index.js': 'export const b = 2;\n',
    });

    await expect(getPackagesRequiringChangesets({ cwd: repo.path('packages/c'), base: 'main' })).resolves.toEqual([
      { name: 'a', dir: 'packages/a', files: ['packages/a/index.js', 'packages/a/src/new.js'] },
      { name: 'b', dir: 'packages/b', files: ['packages/b/index.js'] },
    ]);
  });

  it('compares the working tree, including deleted and unstaged files', async () => {
    await using repo = await createBranch(monorepoFiles(), {});
    await repo.git(['rm', '--quiet', 'packages/a/index.js']);
    await repo.write('packages/b/index.js', 'export const b = 3;\n');

    await expect(getPackagesRequiringChangesets({ cwd: repo.dir, base: 'main' })).resolves.toEqual([
      { name: 'a', dir: 'packages/a', files: ['packages/a/index.js'] },
      { name: 'b', dir: 'packages/b', files: ['packages/b/index.js'] },
    ]);
  });

  it('ignores root files of a monorepo and dotfiles', async () => {
    await using repo = await createBranch(monorepoFiles(), {
      'README.md': '# Root\n',
      '.github/workflows/checks.yml': 'name: Checks\n',
      'packages/a/.eslintrc.json': '{}\n',
    });

    await expect(getPackagesRequiringChangesets({ cwd: repo.dir, base: 'main' })).resolves.toEqual([]);
  });

  const ignoredAndPrivateChanges = {
    'packages/b/index.js': 'export const b = 2;\n',
    'packages/c/index.js': 'export const c = 2;\n',
  };

  it('skips ignored packages and private packages by default', async () => {
    await using repo = await createBranch(monorepoFiles({ ignore: ['b'] }), ignoredAndPrivateChanges);

    await expect(getPackagesRequiringChangesets({ cwd: repo.dir, base: 'main' })).resolves.toEqual([]);
  });

  it('includes private packages with privatePackages.version', async () => {
    await using repo = await createBranch(
      monorepoFiles({ ignore: ['b'], privatePackages: { version: true, tag: false } }),
      ignoredAndPrivateChanges,
    );

    await expect(getPackagesRequiringChangesets({ cwd: repo.dir, base: 'main' })).resolves.toEqual([
      { name: 'c', dir: 'packages/c', files: ['packages/c/index.js'] },
    ]);
  });

  it('applies changedFilePatterns in order, with negations and re-inclusions', async () => {
    await using repo = await createBranch(
      singlePackageFiles({ changedFilePatterns: ['**', '!**/*.test.js', '!scripts/**', 'scripts/release.js'] }),
      {
        'index.js': 'export const single = 2;\n',
        'index.test.js': 'test();\n',
        'scripts/build.js': 'build();\n',
        'scripts/release.js': 'release();\n',
      },
    );

    await expect(getPackagesRequiringChangesets({ cwd: repo.dir, base: 'main' })).resolves.toEqual([
      { name: 'single', dir: '.', files: ['index.js', 'scripts/release.js'] },
    ]);
  });

  it('returns nothing when no changed file matches changedFilePatterns', async () => {
    await using repo = await createBranch(singlePackageFiles({ changedFilePatterns: ['src/**'] }), {
      'index.js': 'export const single = 2;\n',
    });

    await expect(getPackagesRequiringChangesets({ cwd: repo.dir, base: 'main' })).resolves.toEqual([]);
  });

  it('throws an InvalidChangesetsError for an invalid configuration', async () => {
    await using repo = await createBranch(monorepoFiles({ fixed: [['a'], ['a']] }), { 'packages/a/x.js': '1\n' });

    const rejection = await getPackagesRequiringChangesets({ cwd: repo.path('packages/a'), base: 'main' }).catch(
      (error: unknown) => error,
    );

    expect(rejection).toBeInstanceOf(InvalidChangesetsError);
    expect(rejection).toMatchObject({ rootDir: repo.dir });
  });

  it('throws a MissingHistoryError in a shallow clone without the merge base', async () => {
    await using origin = await createBranch(monorepoFiles(), { 'packages/a/index.js': '2\n' });
    await origin.git(['switch', '--quiet', 'main']);
    await origin.commit('main', { 'packages/b/index.js': '2\n' });
    await using clone = await cloneGitFixture(`file://${origin.dir}`, {
      args: ['--depth=1', '--no-single-branch', '--branch=feature'],
    });

    await expect(getPackagesRequiringChangesets({ cwd: clone.dir, base: 'origin/main' })).rejects.toBeInstanceOf(
      MissingHistoryError,
    );
  });
});
