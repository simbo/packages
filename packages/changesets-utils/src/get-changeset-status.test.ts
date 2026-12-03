import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  anyString,
  changeset,
  containing,
  createRepository,
  json,
  monorepoFiles,
  singlePackageFiles,
} from '../tests/repository.js';

import { getChangesetStatus } from './get-changeset-status.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getChangesetStatus()', () => {
  it('reports no changesets when .changeset/ holds only documentation', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/README.md': '# Changesets\n',
      '.changeset/AGENTS.md': '# Rules\n',
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toEqual({
      rootDir: repo.dir,
      files: [],
      problems: [],
      releases: [],
      releasing: false,
      pending: [],
    });
  });

  it('plans the releases of valid changesets', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/minor-a.md': changeset({ a: 'minor' }),
      '.changeset/patch-ab.md': changeset({ a: 'patch', b: 'patch' }),
    });

    await expect(getChangesetStatus({ cwd: repo.path('packages/b') })).resolves.toEqual({
      rootDir: repo.dir,
      files: ['.changeset/minor-a.md', '.changeset/patch-ab.md'],
      problems: [],
      releases: [
        {
          name: 'a',
          dir: 'packages/a',
          type: 'minor',
          oldVersion: '1.0.0',
          newVersion: '1.1.0',
          private: false,
          changesets: ['.changeset/minor-a.md', '.changeset/patch-ab.md'],
        },
        {
          name: 'b',
          dir: 'packages/b',
          type: 'patch',
          oldVersion: '2.0.0',
          newVersion: '2.0.1',
          private: false,
          changesets: ['.changeset/patch-ab.md'],
        },
      ],
      releasing: true,
      pending: ['.changeset/minor-a.md', '.changeset/patch-ab.md'],
    });
  });

  it('counts an empty changeset as pending without releasing', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/empty.md': '---\n---\n\nNo release needed.\n',
      '.changeset/none.md': changeset({ a: 'none' }),
    });

    const status = await getChangesetStatus({ cwd: repo.dir });

    expect(status).toMatchObject({ problems: [], releases: [], releasing: false });
    expect(status.pending).toEqual(['.changeset/empty.md', '.changeset/none.md']);
  });

  it('collects the problems of all invalid changesets and plans the valid ones', async () => {
    await using repo = await createRepository({
      ...monorepoFiles({ ignore: ['b'] }),
      '.changeset/empty-file.md': '',
      '.changeset/no-front-matter.md': 'Just text.\n',
      '.changeset/bad-yaml.md': '---\n"a": [\n---\n\nText.\n',
      '.changeset/bad-type.md': changeset({ a: 'huge' }),
      '.changeset/unknown-package.md': changeset({ missing: 'patch' }),
      '.changeset/mixed.md': changeset({ a: 'patch', b: 'patch' }),
      '.changeset/valid.md': changeset({ a: 'minor' }),
    });

    const status = await getChangesetStatus({ cwd: repo.dir });

    expect(status.files).toEqual([
      '.changeset/bad-type.md',
      '.changeset/bad-yaml.md',
      '.changeset/empty-file.md',
      '.changeset/mixed.md',
      '.changeset/no-front-matter.md',
      '.changeset/unknown-package.md',
      '.changeset/valid.md',
    ]);
    expect(status.problems).toEqual(
      expect.arrayContaining([
        { file: '.changeset/empty-file.md', message: containing('file is empty') },
        { file: '.changeset/no-front-matter.md', message: containing('missing or invalid frontmatter') },
        { file: '.changeset/bad-yaml.md', message: containing('invalid YAML') },
        { file: '.changeset/bad-type.md', message: containing('Invalid change type') },
        { file: '.changeset/unknown-package.md', message: containing('which is not in the workspace') },
        { file: '.changeset/mixed.md', message: containing('Found mixed changeset mixed') },
      ]),
    );
    expect(status.problems).toHaveLength(6);
    expect(status.releases.map(({ name, newVersion }) => [name, newVersion])).toEqual([['a', '1.1.0']]);
    expect(status.pending).toEqual(['.changeset/valid.md']);
  });

  it('keeps changesets of ignored packages out of the plan and of pending', async () => {
    await using repo = await createRepository({
      ...monorepoFiles({ ignore: ['b'] }),
      '.changeset/ignored.md': changeset({ b: 'major' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      files: ['.changeset/ignored.md'],
      problems: [],
      releases: [],
      releasing: false,
      pending: [],
    });
  });

  it('releases private packages with privatePackages.version', async () => {
    await using repo = await createRepository({
      ...monorepoFiles({ privatePackages: { version: true, tag: false } }),
      '.changeset/private.md': changeset({ c: 'minor' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      releases: [{ name: 'c', private: true, newVersion: '3.1.0' }],
      pending: ['.changeset/private.md'],
    });
  });

  it('skips private packages by default', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/private.md': changeset({ c: 'minor' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      problems: [],
      releases: [],
      releasing: false,
      pending: [],
    });
  });

  it('plans pre mode and leaves the changesets of earlier pre releases out', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      'packages/a/package.json': json({ name: 'a', version: '2.0.0-next.0' }),
      '.changeset/pre.json': json({
        mode: 'pre',
        tag: 'next',
        initialVersions: { a: '1.0.0', b: '2.0.0', c: '3.0.0' },
        changesets: [],
      }),
      '.changeset/pre/first.md': changeset({ a: 'major' }),
      '.changeset/second.md': changeset({ a: 'patch' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      files: ['.changeset/pre/first.md', '.changeset/second.md'],
      problems: [],
      releases: [{ name: 'a', newVersion: '2.0.0-next.1', changesets: ['.changeset/second.md'] }],
      releasing: true,
      pending: ['.changeset/second.md'],
    });
  });

  it('reports an invalid pre mode state', async () => {
    await using repo = await createRepository({ ...monorepoFiles(), '.changeset/pre.json': '{ invalid' });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      problems: [{ file: '.changeset/pre.json', message: anyString() }],
    });
  });

  it('reports an invalid configuration and plans nothing', async () => {
    await using repo = await createRepository({
      ...monorepoFiles({ fixed: [['a'], ['a']] }),
      '.changeset/valid.md': changeset({ a: 'patch' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toEqual({
      rootDir: repo.dir,
      files: ['.changeset/valid.md'],
      problems: [{ file: '.changeset/config.json', message: containing('defined in multiple groups') }],
      releases: [],
      releasing: false,
      pending: [],
    });
  });

  it('reports an unreadable configuration', async () => {
    await using repo = await createRepository({ ...monorepoFiles(), '.changeset/config.json': '{ invalid' });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      problems: [{ file: '.changeset/config.json', message: anyString() }],
    });
  });

  it('reads a configuration of the Changesets 2 era', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/config.json': json({
        $schema: 'https://unpkg.com/@changesets/config@3.1.1/schema.json',
        changelog: '@changesets/cli/changelog',
        commit: false,
        fixed: [],
        linked: [],
        access: 'restricted',
        baseBranch: 'main',
        updateInternalDependencies: 'patch',
        ignore: [],
        privatePackages: { version: true, tag: false },
        ___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH: { onlyUpdatePeerDependentsWhenOutOfRange: true },
      }),
      '.changeset/valid.md': changeset({ a: 'patch' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      problems: [],
      releasing: true,
    });
  });

  it('plans a single package repository', async () => {
    await using repo = await createRepository({
      ...singlePackageFiles(),
      '.changeset/fix.md': changeset({ single: 'patch' }),
    });

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      releases: [{ name: 'single', dir: '.', newVersion: '1.0.1' }],
      releasing: true,
    });
  });

  it('plans only changesets since the merge base, but reports problems of all', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/on-main.md': changeset({ a: 'major' }),
      '.changeset/broken-on-main.md': '',
    });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { '.changeset/added.md': changeset({ b: 'minor' }) });

    await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toEqual({
      rootDir: repo.dir,
      files: ['.changeset/added.md'],
      problems: [{ file: '.changeset/broken-on-main.md', message: containing('file is empty') }],
      releases: [expect.objectContaining({ name: 'b', newVersion: '2.1.0' })],
      releasing: true,
      pending: ['.changeset/added.md'],
    });
  });

  it('reports a branch without changesets since the merge base as not releasing', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/on-main.md': changeset({ a: 'patch' }),
    });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { 'packages/a/index.js': 'export const a = 2;\n' });

    await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
      files: [],
      releasing: false,
    });
  });

  describe('rootDir', () => {
    it.each([
      ['the root of a monorepo', monorepoFiles(), '.'],
      ['a package of a monorepo', monorepoFiles(), 'packages/a'],
      ['the root of a single package repository', singlePackageFiles(), '.'],
      ['a subfolder of a single package repository', { ...singlePackageFiles(), 'lib/x.js': '' }, 'lib'],
    ])('is the root with .changeset/ when called from %s', async (_, files, dir) => {
      await using repo = await createRepository({ ...files, '.changeset/fix.md': changeset({}) });

      const status = await getChangesetStatus({ cwd: repo.path(dir) });

      expect(status.rootDir).toBe(repo.dir);
      expect(status.files).toEqual(['.changeset/fix.md']);
    });

    it('is set with an invalid configuration', async () => {
      await using repo = await createRepository({ ...monorepoFiles(), '.changeset/config.json': '{ invalid' });

      await expect(getChangesetStatus({ cwd: repo.path('packages/a') })).resolves.toMatchObject({ rootDir: repo.dir });
    });
  });
});
