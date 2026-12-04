import { getChangedPackagesSinceRef } from '@changesets/git';
import { getPackages } from '@manypkg/get-packages';
import type { GitFixtureFiles } from '@simbo/git-fixture';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRepository, monorepoFiles, singlePackageFiles } from '../tests/repository.js';

import { changedFilesByPackage } from './changed-files-by-package.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('changedFilesByPackage()', () => {
  it.each<[string, GitFixtureFiles, GitFixtureFiles, string[]]>([
    [
      'root files and dotfiles',
      monorepoFiles(),
      { 'packages/a/x.js': '1\n', 'README.md': '1\n', 'packages/b/.x': '1\n' },
      ['**'],
    ],
    ['nested patterns', monorepoFiles(), { 'packages/a/src/x.js': '1\n', 'packages/b/x.js': '1\n' }, ['src/**']],
    ['negations', singlePackageFiles(), { 'docs/a.md': '1\n', 'lib/x.js': '1\n' }, ['**', '!docs/**']],
    ['only excluded files', singlePackageFiles(), { 'docs/a.md': '1\n' }, ['**', '!docs/**']],
    [
      're-inclusions',
      singlePackageFiles(),
      { 'docs/a.md': '1\n', 'docs/api.md': '1\n' },
      ['**', '!docs/**', 'docs/api.md'],
    ],
  ])('agrees with getChangedPackagesSinceRef() of @changesets/git: %s', async (_name, files, changes, patterns) => {
    await using repo = await createRepository(files);
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', changes);
    const mergeBase = await repo.git(['merge-base', 'main', 'HEAD']);
    const { packages } = await getPackages(repo.dir);

    const filesByDir = await changedFilesByPackage(repo.dir, mergeBase, packages, patterns);
    const expected = await getChangedPackagesSinceRef({ cwd: repo.dir, ref: mergeBase, changedFilePatterns: patterns });

    const derived = packages.filter(pkg => (filesByDir.get(pkg.dir) ?? []).length > 0).map(pkg => pkg.dir);
    expect(derived.toSorted((a, b) => a.localeCompare(b))).toEqual(
      expected.map(pkg => pkg.dir).toSorted((a, b) => a.localeCompare(b)),
    );
  });

  it('assigns files in directories that start with two dots to their package', async () => {
    await using repo = await createRepository(monorepoFiles());
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { 'packages/a/..config/x.md': '1\n' });
    const mergeBase = await repo.git(['merge-base', 'main', 'HEAD']);
    const { packages } = await getPackages(repo.dir);

    const filesByDir = await changedFilesByPackage(repo.dir, mergeBase, packages, ['..config/**']);

    expect(filesByDir.get(repo.path('packages/a'))).toEqual(['packages/a/..config/x.md']);
  });
});
