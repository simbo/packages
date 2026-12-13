import { rm } from 'node:fs/promises';

import { cloneGitFixture } from '@simbo/git-fixture';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  changeset,
  containing,
  createRepository,
  json,
  monorepoFiles,
  singlePackageFiles,
} from '../tests/repository.js';

import type { ConsumedChangesetMatch, FindConsumedChangesetsOptions } from './changesets-utils.types.js';
import { MissingHistoryError } from './errors.js';
import { findConsumedChangesets } from './find-consumed-changesets.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

/**
 * Creates a repository whose `main` released `.changeset/released.md`, and a
 * stacked branch `feature` that still holds it from before the squash merge.
 *
 * @returns The fixture.
 */
async function createStackedRepository(): ReturnType<typeof createRepository> {
  const repo = await createRepository(monorepoFiles());
  await repo.git(['switch', '--quiet', '--create', 'feature']);
  await repo.commit('first feature', { '.changeset/released.md': changeset({ a: 'patch' }) });
  await repo.commit('second feature', { '.changeset/new.md': changeset({ b: 'patch' }) });
  await repo.git(['switch', '--quiet', 'main']);
  await repo.commit('squash merge of the first feature', { '.changeset/released.md': changeset({ a: 'patch' }) });
  await repo.git(['rm', '--quiet', '.changeset/released.md']);
  await repo.commit('release');
  await repo.git(['switch', '--quiet', 'feature']);
  return repo;
}

describe('findConsumedChangesets()', () => {
  it('finds changesets whose contents were deleted in the history of a ref', async () => {
    await using repo = await createStackedRepository();

    await expect(
      findConsumedChangesets({
        cwd: repo.path('packages/a'),
        files: ['.changeset/new.md', '.changeset/released.md', '.changeset/unknown.md'],
        refs: ['main'],
      }),
    ).resolves.toEqual(['.changeset/released.md']);
    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/released.md'], refs: ['feature'] }),
    ).resolves.toEqual([]);
  });

  it('finds a deletion behind a merge that brought the changeset back', async () => {
    await using repo = await createStackedRepository();
    await repo.git(['merge', '--quiet', '--no-edit', 'main']);

    await expect(repo.gitSucceeds(['cat-file', '-e', 'HEAD:.changeset/released.md'])).resolves.toBe(true);
    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/released.md'], refs: ['HEAD'] }),
    ).resolves.toEqual(['.changeset/released.md']);
  });

  it('finds changesets that a merge dropped', async () => {
    await using repo = await createRepository(monorepoFiles());
    await repo.git(['switch', '--quiet', '--create', 'side']);
    await repo.commit('side', { 'packages/a/index.js': 'export const a = 2;\n' });
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('add', { '.changeset/dropped.md': changeset({ a: 'patch' }) });
    await repo.git(['merge', '--quiet', '--no-commit', 'side']);
    await repo.git(['rm', '--quiet', '.changeset/dropped.md']);
    await repo.commit('merge side and drop the changeset');

    await expect(repo.git(['log', '--format=%s', '--diff-filter=D', '--', '.changeset/dropped.md'])).resolves.toBe('');
    await repo.write('.changeset/dropped.md', changeset({ a: 'patch' }));
    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/dropped.md'], refs: ['main'] }),
    ).resolves.toEqual(['.changeset/dropped.md']);
  });

  it('checks every ref and keeps the order of the files', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/z.md': changeset({ a: 'patch' }),
      '.changeset/a.md': changeset({ a: 'patch' }),
    });
    await repo.git(['switch', '--quiet', '--create', 'other']);
    await repo.git(['rm', '--quiet', '.changeset/a.md']);
    await repo.commit('release a');
    await repo.git(['switch', '--quiet', 'main']);
    await repo.git(['rm', '--quiet', '.changeset/z.md']);
    await repo.commit('release z');
    await repo.write('.changeset/z.md', changeset({ a: 'patch' }));

    await expect(
      findConsumedChangesets({
        cwd: repo.dir,
        files: ['.changeset/z.md', '.changeset/a.md'],
        refs: ['main', 'other', 'main'],
      }),
    ).resolves.toEqual(['.changeset/z.md', '.changeset/a.md']);
  });

  it('does not count a new changeset that reuses the name of a consumed one with other contents', async () => {
    await using repo = await createStackedRepository();
    await repo.write('.changeset/released.md', changeset({ b: 'minor' }, 'Another change.'));

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/released.md'], refs: ['main'] }),
    ).resolves.toEqual([]);
  });

  it('counts a consumed changeset that was added again with the same contents', async () => {
    await using repo = await createRepository({ ...monorepoFiles(), '.changeset/again.md': changeset({ a: 'patch' }) });
    await repo.git(['rm', '--quiet', '.changeset/again.md']);
    await repo.commit('release');
    await repo.commit('add the changeset again', { '.changeset/again.md': changeset({ a: 'patch' }) });

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/again.md'], refs: ['main'] }),
    ).resolves.toEqual(['.changeset/again.md']);
  });

  it('compares the working tree, not the committed changeset, and never counts a missing file', async () => {
    await using repo = await createStackedRepository();
    await repo.write('.changeset/released.md', changeset({ a: 'minor' }));

    await expect(
      findConsumedChangesets({
        cwd: repo.dir,
        files: ['.changeset/released.md', '.changeset/missing.md'],
        refs: ['main'],
      }),
    ).resolves.toEqual([]);
  });

  it('counts a changeset whose contents match an older deleted version', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/reused.md': changeset({ a: 'patch' }),
    });
    await repo.git(['rm', '--quiet', '.changeset/reused.md']);
    await repo.commit('first release');
    await repo.commit('reuse the name', { '.changeset/reused.md': changeset({ b: 'minor' }, 'Another change.') });
    await repo.git(['rm', '--quiet', '.changeset/reused.md']);
    await repo.commit('second release');
    await repo.write('.changeset/reused.md', changeset({ a: 'patch' }));

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/reused.md'], refs: ['main'] }),
    ).resolves.toEqual(['.changeset/reused.md']);
  });

  it('does not count a changeset whose text changed after it was consumed', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/edited.md': changeset({ a: 'patch' }),
    });
    await repo.git(['switch', '--quiet', '--create', 'stacked']);
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('edit in review', { '.changeset/edited.md': changeset({ a: 'patch' }, 'An edited change.') });
    await repo.git(['rm', '--quiet', '.changeset/edited.md']);
    await repo.commit('release');
    await repo.git(['switch', '--quiet', 'stacked']);

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/edited.md'], refs: ['main'] }),
    ).resolves.toEqual([]);
  });

  it('compares the files at ref instead of the working tree', async () => {
    await using repo = await createStackedRepository();
    await repo.git(['rm', '--quiet', '.changeset/released.md']);
    await repo.commit('drop the changeset on the feature branch');

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/released.md'], refs: ['main'] }),
    ).resolves.toEqual([]);
    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/released.md'], refs: ['main'], ref: 'HEAD~1' }),
    ).resolves.toEqual(['.changeset/released.md']);
  });

  it('compares the files at ref when the root is a subdirectory of the Git repository', async () => {
    const files = Object.fromEntries(
      Object.entries({ ...singlePackageFiles(), '.changeset/released.md': changeset({ single: 'patch' }) }).map(
        ([path, contents]) => [`project/${path}`, contents],
      ),
    );
    await using repo = await createRepository(files);
    const before = await repo.git(['rev-parse', 'HEAD']);
    await repo.git(['rm', '--quiet', 'project/.changeset/released.md']);
    await repo.commit('release');

    await expect(
      findConsumedChangesets({
        cwd: repo.path('project'),
        files: ['.changeset/released.md'],
        refs: ['main'],
        ref: before,
      }),
    ).resolves.toEqual(['.changeset/released.md']);
  });

  it('throws for an unknown ref to read the files at', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/a.md'], refs: ['main'], ref: 'missing' }),
    ).rejects.toThrow('Cannot resolve the Git ref "missing" to a commit.');
  });

  it('counts every deletion of the same path with match path, whatever the contents', async () => {
    await using repo = await createStackedRepository();
    await repo.write('.changeset/released.md', changeset({ b: 'minor' }, 'Another change.'));

    await expect(
      findConsumedChangesets({
        cwd: repo.dir,
        files: ['.changeset/new.md', '.changeset/released.md'],
        refs: ['main'],
        match: 'path',
      }),
    ).resolves.toEqual(['.changeset/released.md']);
  });

  it('counts a missing file with match path and only checks that ref exists', async () => {
    await using repo = await createStackedRepository();
    await repo.git(['rm', '--quiet', '.changeset/released.md']);
    const options: FindConsumedChangesetsOptions = {
      cwd: repo.dir,
      files: ['.changeset/released.md'],
      refs: ['main'],
      match: 'path',
    };

    await expect(findConsumedChangesets({ ...options, ref: 'feature' })).resolves.toEqual(['.changeset/released.md']);
    await expect(findConsumedChangesets({ ...options, ref: 'missing' })).rejects.toThrow(
      'Cannot resolve the Git ref "missing" to a commit.',
    );
  });

  it('finds a deletion behind a merge and pre mode changesets with match path', async () => {
    await using repo = await createStackedRepository();
    await repo.git(['merge', '--quiet', '--no-edit', 'main']);
    await repo.commit('enter pre mode', {
      '.changeset/pre.json': json({
        mode: 'pre',
        tag: 'next',
        initialVersions: { a: '1.0.0', b: '2.0.0', c: '3.0.0' },
        changesets: ['new'],
      }),
    });

    await expect(
      findConsumedChangesets({
        cwd: repo.dir,
        files: ['.changeset/new.md', '.changeset/released.md'],
        refs: ['HEAD'],
        match: 'path',
      }),
    ).resolves.toEqual(['.changeset/new.md', '.changeset/released.md']);
  });

  it('throws a TypeError for an unknown match', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(
      findConsumedChangesets({
        cwd: repo.dir,
        files: ['.changeset/a.md'],
        refs: ['main'],
        match: 'name' as unknown as ConsumedChangesetMatch,
      }),
    ).rejects.toThrow(new TypeError('The match "name" is neither "contents" nor "path".'));
  });

  it('finds changesets that pre mode consumed at a ref', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/pre.json': json({
        mode: 'pre',
        tag: 'next',
        initialVersions: { a: '1.0.0', b: '2.0.0', c: '3.0.0' },
        changesets: ['consumed', 'pre/old'],
      }),
      '.changeset/consumed.md': changeset({ a: 'patch' }),
      '.changeset/pending.md': changeset({ a: 'patch' }),
    });

    await expect(
      findConsumedChangesets({
        cwd: repo.dir,
        files: ['.changeset/pending.md', '.changeset/consumed.md', '.changeset/pre/old.md'],
        refs: ['main'],
      }),
    ).resolves.toEqual(['.changeset/consumed.md', '.changeset/pre/old.md']);
  });

  it('works when the root is a subdirectory of the Git repository', async () => {
    const files = Object.fromEntries(
      Object.entries({
        ...singlePackageFiles(),
        '.changeset/released.md': changeset({ single: 'patch' }),
        '.changeset/pre.json': json({
          mode: 'pre',
          tag: 'next',
          initialVersions: { single: '1.0.0' },
          changesets: ['in-pre'],
        }),
      }).map(([path, contents]) => [`project/${path}`, contents]),
    );
    await using repo = await createRepository({ ...files, '.changeset/pre.json': json({ changesets: ['other'] }) });
    await repo.git(['rm', '--quiet', 'project/.changeset/released.md']);
    await repo.commit('release');
    await repo.write('project/.changeset/released.md', changeset({ single: 'patch' }));

    await expect(
      findConsumedChangesets({
        cwd: repo.path('project'),
        files: ['.changeset/released.md', '.changeset/in-pre.md', '.changeset/other.md'],
        refs: ['main'],
      }),
    ).resolves.toEqual(['.changeset/released.md', '.changeset/in-pre.md']);
  });

  it('returns nothing without files, but still checks the refs', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(findConsumedChangesets({ cwd: repo.dir, files: [], refs: ['main'] })).resolves.toEqual([]);
    await expect(findConsumedChangesets({ cwd: repo.dir, files: [], refs: ['missing'] })).rejects.toThrow(
      'Cannot resolve the Git ref "missing" to a commit.',
    );
  });

  it('throws for an unknown ref', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(
      findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/a.md'], refs: ['main', 'missing'] }),
    ).rejects.toThrow('Cannot resolve the Git ref "missing" to a commit.');
  });

  it('throws outside a Git repository', async () => {
    await using repo = await createRepository(monorepoFiles());
    await rm(repo.path('.git'), { recursive: true });

    await expect(findConsumedChangesets({ cwd: repo.dir, files: [], refs: ['main'] })).rejects.toThrow(
      'Git cannot open a repository',
    );
  });

  it('throws a MissingHistoryError for a ref outside the history of a shallow clone', async () => {
    await using origin = await createRepository(monorepoFiles());
    await origin.commit('second');
    await using clone = await cloneGitFixture(`file://${origin.dir}`, { args: ['--depth=1'] });

    const rejection = await findConsumedChangesets({ cwd: clone.dir, files: [], refs: ['HEAD~1'] }).catch(
      (error: unknown) => error,
    );

    expect(rejection).toBeInstanceOf(MissingHistoryError);
    expect(rejection).toMatchObject({ ref: 'HEAD~1', message: containing('the commit of "HEAD~1"') });
  });

  it.each([
    ['invalid JSON', '{ invalid', 'Cannot parse .changeset/pre.json at "main".'],
    ['no list of IDs', json({ mode: 'pre', changesets: [1] }), 'are not a list of IDs'],
  ])('throws for a pre mode state with %s', async (_, contents, message) => {
    await using repo = await createRepository({ ...monorepoFiles(), '.changeset/pre.json': contents });

    await expect(findConsumedChangesets({ cwd: repo.dir, files: ['.changeset/a.md'], refs: ['main'] })).rejects.toThrow(
      message,
    );
  });
});
