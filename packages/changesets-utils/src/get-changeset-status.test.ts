import { chmod, mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { env } from 'node:process';

import { cloneGitFixture, type GitFixture } from '@simbo/git-fixture';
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

import { MissingHistoryError } from './errors.js';
import { getChangesetStatus } from './get-changeset-status.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

/**
 * Lists the worktrees of a repository.
 *
 * @param repo - The repository.
 * @returns The worktree paths.
 */
async function worktrees(repo: GitFixture): Promise<string[]> {
  const output = await repo.git(['worktree', 'list', '--porcelain']);
  return output
    .split('\n')
    .filter(line => line.startsWith('worktree '))
    .map(line => line.slice('worktree '.length));
}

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
      added: [],
      changed: [],
      problems: [],
      releases: [],
      releasing: false,
      pending: [],
      allPending: [],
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
      added: ['.changeset/minor-a.md', '.changeset/patch-ab.md'],
      changed: [],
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
      allPending: ['.changeset/minor-a.md', '.changeset/patch-ab.md'],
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

    await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
      problems: [{ file: '.changeset/pre.json', message: anyString() }],
    });
  });

  describe('pre mode state of Changesets 2', () => {
    const oldPreState = (mode: string): string =>
      json({ mode, tag: 'next', initialVersions: { a: '1.0.0', b: '2.0.0', c: '3.0.0' }, changesets: ['earlier'] });

    it('leaves the changesets of earlier pre releases out without moving them', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        'packages/a/package.json': json({ name: 'a', version: '2.0.0-next.0' }),
        '.changeset/pre.json': oldPreState('pre'),
        '.changeset/earlier.md': changeset({ a: 'major' }),
        '.changeset/later.md': changeset({ a: 'patch' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
        files: ['.changeset/earlier.md', '.changeset/later.md'],
        problems: [],
        releases: [{ name: 'a', newVersion: '2.0.0-next.1', changesets: ['.changeset/later.md'] }],
        pending: ['.changeset/later.md'],
        allPending: ['.changeset/later.md'],
      });
      await expect(repo.git(['status', '--porcelain', '--untracked-files=all'])).resolves.toBe('');
    });

    it('plans the changesets of earlier pre releases when exiting pre mode', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        'packages/a/package.json': json({ name: 'a', version: '2.0.0-next.0' }),
        '.changeset/pre.json': oldPreState('exit'),
        '.changeset/earlier.md': changeset({ a: 'major' }),
        '.changeset/later.md': changeset({ a: 'patch' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
        problems: [],
        releases: [{ name: 'a', newVersion: '2.0.0' }],
        pending: ['.changeset/earlier.md', '.changeset/later.md'],
      });
      await expect(repo.git(['status', '--porcelain', '--untracked-files=all'])).resolves.toBe('');
    });

    it('reports a problem of a changeset of an earlier pre release', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        'packages/a/package.json': json({ name: 'a', version: '2.0.0-next.0' }),
        '.changeset/pre.json': oldPreState('pre'),
        '.changeset/earlier.md': changeset({ missing: 'major' }),
        '.changeset/later.md': changeset({ a: 'patch' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
        problems: [{ file: '.changeset/earlier.md', message: containing('which is not in the workspace') }],
        releases: [{ name: 'a', newVersion: '2.0.0-next.1' }],
        pending: ['.changeset/later.md'],
      });
    });

    it.each([
      ['a state of null', 'null'],
      ['changesets of null', json({ mode: 'pre', tag: 'next', changesets: null })],
    ])('accepts %s, as Changesets does', async (_name, preJson) => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/pre.json': preJson,
        '.changeset/later.md': changeset({ a: 'patch' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
        problems: [],
        pending: ['.changeset/later.md'],
      });
    });

    it('reports changesets that are not a list of IDs', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/pre.json': json({ mode: 'pre', tag: 'next', changesets: [1] }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir })).resolves.toMatchObject({
        problems: [{ file: '.changeset/pre.json', message: containing('not a list of IDs') }],
      });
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
      added: ['.changeset/valid.md'],
      changed: [],
      problems: [{ file: '.changeset/config.json', message: containing('defined in multiple groups') }],
      releases: [],
      releasing: false,
      pending: [],
      allPending: [],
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
      added: ['.changeset/added.md'],
      changed: [],
      problems: [{ file: '.changeset/broken-on-main.md', message: containing('file is empty') }],
      releases: [expect.objectContaining({ name: 'b', newVersion: '2.1.0' })],
      releasing: true,
      pending: ['.changeset/added.md'],
      allPending: ['.changeset/added.md', '.changeset/on-main.md'],
    });
  });

  describe('allPending', () => {
    it('equals pending without since', async () => {
      await using repo = await createRepository({
        ...monorepoFiles({ ignore: ['b'] }),
        '.changeset/empty.md': '---\n---\n\nNo release needed.\n',
        '.changeset/ignored.md': changeset({ b: 'major' }),
        '.changeset/mixed.md': changeset({ a: 'patch', b: 'patch' }),
        '.changeset/valid.md': changeset({ a: 'minor' }),
      });

      const status = await getChangesetStatus({ cwd: repo.dir });

      expect(status.pending).toEqual(['.changeset/empty.md', '.changeset/valid.md']);
      expect(status.allPending).toEqual(status.pending);
    });

    it('lists the pending changesets of all changesets with since, without those with a problem', async () => {
      await using repo = await createRepository({
        ...monorepoFiles({ ignore: ['c'] }),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
        '.changeset/empty-on-main.md': '---\n---\n\nNo release needed.\n',
        '.changeset/ignored-on-main.md': changeset({ c: 'major' }),
        '.changeset/mixed-on-main.md': changeset({ a: 'patch', c: 'patch' }),
        '.changeset/unknown-on-main.md': changeset({ missing: 'patch' }),
        '.changeset/broken-on-main.md': '',
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        '.changeset/added.md': changeset({ b: 'minor' }),
        '.changeset/empty-on-main.md': '---\n"b": patch\n---\n\nNow a patch.\n',
      });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        files: ['.changeset/added.md', '.changeset/empty-on-main.md'],
        problems: [
          { file: '.changeset/broken-on-main.md', message: containing('file is empty') },
          { file: '.changeset/mixed-on-main.md', message: containing('Found mixed changeset mixed-on-main') },
          { file: '.changeset/unknown-on-main.md', message: containing('which is not in the workspace') },
        ],
        releases: [expect.objectContaining({ name: 'b', newVersion: '2.1.0' })],
        pending: ['.changeset/added.md', '.changeset/empty-on-main.md'],
        allPending: ['.changeset/added.md', '.changeset/empty-on-main.md', '.changeset/on-main.md'],
      });
    });

    it('lists all pending changesets when nothing changed since the merge base', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { 'packages/a/index.js': 'export const a = 2;\n' });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        files: [],
        pending: [],
        allPending: ['.changeset/on-main.md'],
      });
    });

    it('reports a problem of a changeset since the merge base once', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        '.changeset/added.md': changeset({ b: 'minor' }),
        '.changeset/unknown.md': changeset({ missing: 'patch' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        files: ['.changeset/added.md', '.changeset/unknown.md'],
        problems: [{ file: '.changeset/unknown.md', message: containing('which is not in the workspace') }],
        releases: [expect.objectContaining({ name: 'b', newVersion: '2.1.0' })],
        pending: ['.changeset/added.md'],
        allPending: ['.changeset/added.md', '.changeset/on-main.md'],
      });
    });

    it('plans a branch whose changesets all changed since the merge base', async () => {
      await using repo = await createRepository(monorepoFiles());
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        '.changeset/first.md': changeset({ a: 'minor' }),
        '.changeset/second.md': changeset({ b: 'patch' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        releases: [expect.objectContaining({ name: 'a' }), expect.objectContaining({ name: 'b' })],
        pending: ['.changeset/first.md', '.changeset/second.md'],
        allPending: ['.changeset/first.md', '.changeset/second.md'],
      });
    });

    it('leaves the changesets of earlier pre releases out in pre mode', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        'packages/a/package.json': json({ name: 'a', version: '2.0.0-next.0' }),
        '.changeset/pre.json': json({
          mode: 'pre',
          tag: 'next',
        }),
        '.changeset/pre/first.md': changeset({ a: 'major' }),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { '.changeset/added.md': changeset({ b: 'minor' }) });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        files: ['.changeset/added.md'],
        problems: [],
        pending: ['.changeset/added.md'],
        allPending: ['.changeset/added.md', '.changeset/on-main.md'],
      });
    });

    it('is empty without a valid configuration', async () => {
      await using repo = await createRepository({
        ...monorepoFiles({ fixed: [['a'], ['a']] }),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { '.changeset/added.md': changeset({ b: 'minor' }) });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        pending: [],
        allPending: [],
      });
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

  describe('added and changed', () => {
    it('tells changesets added since the merge base from modified ones', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/modified.md': changeset({ a: 'patch' }),
        '.changeset/untouched.md': changeset({ b: 'patch' }),
        '.changeset/pre/modified-pre.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        '.changeset/modified.md': changeset({ a: 'minor' }),
        '.changeset/pre/modified-pre.md': changeset({ a: 'minor' }),
        '.changeset/new.md': changeset({ b: 'minor' }),
        '.changeset/pre/new-pre.md': changeset({ b: 'minor' }),
      });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        files: [
          '.changeset/modified.md',
          '.changeset/new.md',
          '.changeset/pre/modified-pre.md',
          '.changeset/pre/new-pre.md',
        ],
        added: ['.changeset/new.md', '.changeset/pre/new-pre.md'],
        changed: ['.changeset/modified.md', '.changeset/pre/modified-pre.md'],
      });
    });

    it('counts a changeset that the merge base deleted and the branch brings back as added', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/back.md': changeset({ a: 'patch' }),
      });
      await repo.git(['rm', '--quiet', '.changeset/back.md']);
      await repo.commit('release');
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { '.changeset/back.md': changeset({ a: 'patch' }) });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        added: ['.changeset/back.md'],
        changed: [],
      });
    });

    it('counts invalid changesets', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/broken.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { '.changeset/broken.md': '', '.changeset/new-broken.md': '' });

      await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({
        added: ['.changeset/new-broken.md'],
        changed: ['.changeset/broken.md'],
      });
    });

    it('works when the root is a subdirectory of the Git repository', async () => {
      const files = Object.fromEntries(
        Object.entries({ ...singlePackageFiles(), '.changeset/old.md': changeset({ single: 'patch' }) }).map(
          ([path, contents]) => [`project/${path}`, contents],
        ),
      );
      await using repo = await createRepository(files);
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        'project/.changeset/old.md': changeset({ single: 'minor' }),
        'project/.changeset/new.md': changeset({ single: 'minor' }),
      });

      await expect(getChangesetStatus({ cwd: repo.path('project'), since: 'main' })).resolves.toMatchObject({
        rootDir: repo.path('project'),
        added: ['.changeset/new.md'],
        changed: ['.changeset/old.md'],
      });
    });
  });

  describe('ref', () => {
    it('reads the changesets, configuration, and packages at the ref instead of the working tree', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        'packages/a/package.json': json({ name: 'a', version: '1.5.0' }),
        '.changeset/committed.md': changeset({ b: 'minor' }),
      });
      await repo.writeFiles({ '.changeset/uncommitted.md': changeset({ b: 'major' }) });

      await expect(getChangesetStatus({ cwd: repo.path('packages/b'), ref: 'main' })).resolves.toEqual({
        rootDir: repo.dir,
        files: ['.changeset/on-main.md'],
        added: ['.changeset/on-main.md'],
        changed: [],
        problems: [],
        releases: [expect.objectContaining({ name: 'a', dir: 'packages/a', oldVersion: '1.0.0', newVersion: '1.0.1' })],
        releasing: true,
        pending: ['.changeset/on-main.md'],
        allPending: ['.changeset/on-main.md'],
      });
      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'HEAD' })).resolves.toMatchObject({
        files: ['.changeset/committed.md', '.changeset/on-main.md'],
      });
      expect(await worktrees(repo)).toEqual([repo.dir]);
    });

    it('compares the ref, not HEAD, with since', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', {
        '.changeset/on-main.md': changeset({ a: 'minor' }),
        '.changeset/feature.md': changeset({ b: 'minor' }),
      });
      await repo.git(['switch', '--quiet', 'main']);

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'feature', since: 'main' })).resolves.toMatchObject({
        rootDir: repo.dir,
        files: ['.changeset/feature.md', '.changeset/on-main.md'],
        added: ['.changeset/feature.md'],
        changed: ['.changeset/on-main.md'],
      });
    });

    it('lists all pending changesets at the ref with since', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { '.changeset/feature.md': changeset({ b: 'minor' }) });
      await repo.git(['switch', '--quiet', 'main']);
      await repo.writeFiles({ '.changeset/uncommitted.md': changeset({ b: 'major' }) });

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'feature', since: 'main' })).resolves.toMatchObject({
        pending: ['.changeset/feature.md'],
        allPending: ['.changeset/feature.md', '.changeset/on-main.md'],
      });
    });

    it('keeps rootDir in the repository when the root is a subdirectory', async () => {
      const files = Object.fromEntries(
        Object.entries({ ...singlePackageFiles(), '.changeset/fix.md': changeset({ single: 'patch' }) }).map(
          ([path, contents]) => [`project/${path}`, contents],
        ),
      );
      await using repo = await createRepository(files);

      await expect(getChangesetStatus({ cwd: repo.path('project'), ref: 'main' })).resolves.toMatchObject({
        rootDir: repo.path('project'),
        files: ['.changeset/fix.md'],
        releases: [{ name: 'single', dir: '.', newVersion: '1.0.1' }],
      });
    });

    it('finds the root from a cwd that does not exist at the ref', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.changeset/on-main.md': changeset({ a: 'patch' }),
      });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { 'packages/d/package.json': json({ name: 'd', version: '1.0.0' }) });

      await expect(getChangesetStatus({ cwd: repo.path('packages/d'), ref: 'main' })).resolves.toMatchObject({
        rootDir: repo.dir,
        files: ['.changeset/on-main.md'],
      });
    });

    it('keeps the symbolic links of cwd in rootDir, as without a ref', async () => {
      await using repo = await createRepository(monorepoFiles());
      const tempRoot = await realpath(tmpdir());
      const linkDir = await mkdtemp(join(tempRoot, 'changesets-utils-test-'));
      try {
        const link = join(linkDir, 'repo');
        await symlink(repo.dir, link);

        const withoutRef = await getChangesetStatus({ cwd: join(link, 'packages/a') });
        const withRef = await getChangesetStatus({ cwd: join(link, 'packages/a'), ref: 'main' });

        expect(withoutRef.rootDir).toBe(link);
        expect(withRef.rootDir).toBe(link);
      } finally {
        await rm(linkDir, { recursive: true, force: true });
      }
    });

    it('does not run the Git LFS filter', async () => {
      await using repo = await createRepository({
        ...monorepoFiles(),
        '.gitattributes': '*.bin filter=lfs\n',
        'packages/a/data.bin': 'pointer\n',
        '.changeset/fix.md': changeset({ a: 'patch' }),
      });
      // A failing required filter fails the checkout, as Git LFS without network access would.
      await repo.git(['config', 'filter.lfs.smudge', 'exit 1']);
      await repo.git(['config', 'filter.lfs.process', 'exit 1']);
      await repo.git(['config', 'filter.lfs.required', 'true']);

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'main' })).resolves.toMatchObject({
        files: ['.changeset/fix.md'],
      });
    });

    it('keeps the index of the caller when GIT_INDEX_FILE is set, as in hooks', async () => {
      await using repo = await createRepository({ ...monorepoFiles(), '.changeset/fix.md': changeset({ a: 'patch' }) });
      await repo.git(['switch', '--quiet', '--create', 'feature']);
      await repo.commit('feature', { '.changeset/feature.md': changeset({ b: 'patch' }) });
      await repo.writeFiles({ 'staged.js': 'export {};\n' });
      await repo.git(['add', 'staged.js']);

      for (const indexFile of [repo.path('.git/index'), '.git/index']) {
        vi.stubEnv('GIT_INDEX_FILE', indexFile);

        await expect(getChangesetStatus({ cwd: repo.dir, ref: 'HEAD', since: 'main' })).resolves.toMatchObject({
          files: ['.changeset/feature.md'],
        });
        expect(env.GIT_INDEX_FILE).toBe(indexFile);

        vi.stubEnv('GIT_INDEX_FILE', undefined);
        await expect(repo.git(['diff', '--cached', '--name-only'])).resolves.toBe('staged.js');
      }
      expect(await worktrees(repo)).toEqual([repo.dir]);
    });

    it('works in a hook of a linked worktree, where GIT_DIR is set', async () => {
      await using repo = await createRepository(monorepoFiles());
      const base = await repo.git(['rev-parse', 'HEAD']);
      await repo.commit('main', { '.changeset/on-main.md': changeset({ a: 'patch' }) });
      const tempRoot = await realpath(tmpdir());
      const linkedDir = join(await mkdtemp(join(tempRoot, 'changesets-utils-test-')), 'linked');
      try {
        // The linked worktree lacks the changeset of `main`, so its index and HEAD would hide it.
        await repo.git(['worktree', 'add', '--quiet', '-b', 'linked', linkedDir, base]);
        const gitDir = await repo.git(['-C', linkedDir, 'rev-parse', '--absolute-git-dir']);
        vi.stubEnv('GIT_DIR', gitDir);
        vi.stubEnv('GIT_INDEX_FILE', join(gitDir, 'index'));

        await expect(
          getChangesetStatus({ cwd: join(linkedDir, 'packages/a'), ref: 'main', since: base }),
        ).resolves.toMatchObject({ rootDir: linkedDir, files: ['.changeset/on-main.md'] });
        expect(env.GIT_DIR).toBe(gitDir);
      } finally {
        vi.stubEnv('GIT_DIR', undefined);
        vi.stubEnv('GIT_INDEX_FILE', undefined);
        await rm(join(linkedDir, '..'), { recursive: true, force: true });
      }
    });

    it('does not run the hooks of the repository', async () => {
      await using repo = await createRepository({ ...monorepoFiles(), '.changeset/fix.md': changeset({ a: 'patch' }) });
      // A failing post-checkout hook fails `git worktree add`.
      await repo.write('.git/hooks/post-checkout', '#!/bin/sh\nexit 1\n');
      await chmod(repo.path('.git/hooks/post-checkout'), 0o755);

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'main' })).resolves.toMatchObject({
        files: ['.changeset/fix.md'],
      });
    });

    it('removes the worktree when reading fails', async () => {
      await using repo = await createRepository(monorepoFiles());
      await repo.git(['switch', '--quiet', '--create', 'without-changesets']);
      await repo.git(['rm', '--quiet', '-r', '.changeset']);
      await repo.commit('remove .changeset');
      await repo.git(['switch', '--quiet', 'main']);

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'without-changesets' })).rejects.toThrow();
      expect(await worktrees(repo)).toEqual([repo.dir]);
    });

    it('rethrows the error of a failing checkout', async () => {
      await using repo = await createRepository(monorepoFiles());
      // Git cannot register a worktree when `.git/worktrees` is a file.
      await repo.write('.git/worktrees', '');

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'main' })).rejects.toThrow(
        'could not create leading directories',
      );
    });

    it('throws for an unknown ref', async () => {
      await using repo = await createRepository(monorepoFiles());

      await expect(getChangesetStatus({ cwd: repo.dir, ref: 'missing' })).rejects.toThrow(
        'Cannot resolve the Git ref "missing" to a commit.',
      );
      expect(await worktrees(repo)).toEqual([repo.dir]);
    });

    it('throws a MissingHistoryError for a ref outside the history of a shallow clone', async () => {
      await using origin = await createRepository(monorepoFiles());
      await origin.commit('second');
      await using clone = await cloneGitFixture(`file://${origin.dir}`, { args: ['--depth=1'] });

      await expect(getChangesetStatus({ cwd: clone.dir, ref: 'HEAD~1' })).rejects.toBeInstanceOf(MissingHistoryError);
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
