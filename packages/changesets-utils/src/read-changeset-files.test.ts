import { readChangesets } from '@changesets/read';
import { cloneGitFixture } from '@simbo/git-fixture';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { changeset, containing, createRepository, monorepoFiles, singlePackageFiles } from '../tests/repository.js';

import { MissingHistoryError } from './errors.js';
import { getChangesetStatus } from './get-changeset-status.js';
import { readChangesetFiles } from './read-changeset-files.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('readChangesetFiles()', () => {
  it('reads changesets with the rules of @changesets/read', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/README.md': '# Changesets\n',
      '.changeset/readme.MD': '# Changesets\n',
      '.changeset/AGENTS.md': '# Rules\n',
      '.changeset/CLAUDE.md': '@AGENTS.md\n',
      '.changeset/.hidden.md': changeset({ a: 'patch' }),
      '.changeset/notes.txt': 'not a changeset\n',
      '.changeset/brave-cats.md': changeset({ a: 'minor' }, 'Add a feature.'),
      '.changeset/empty-release.md': '---\n---\n\nNothing to release.\n',
      '.changeset/pre/old-dogs.md': changeset({ b: 'patch' }),
    });

    const files = await readChangesetFiles({ cwd: repo.path('packages/a') });

    expect(files).toEqual([
      {
        id: 'brave-cats',
        file: '.changeset/brave-cats.md',
        summary: 'Add a feature.',
        releases: [{ name: 'a', type: 'minor' }],
      },
      { id: 'empty-release', file: '.changeset/empty-release.md', summary: 'Nothing to release.', releases: [] },
      {
        id: 'pre/old-dogs',
        file: '.changeset/pre/old-dogs.md',
        summary: 'A change.',
        releases: [{ name: 'b', type: 'patch' }],
      },
    ]);
    const ids = (await readChangesets(repo.dir)).map(({ id }) => id).toSorted((a, b) => a.localeCompare(b));
    expect(files.map(({ id }) => id)).toEqual(ids);
  });

  it('returns no files when .changeset/ holds only documentation', async () => {
    await using repo = await createRepository({ ...singlePackageFiles(), '.changeset/README.md': '# Changesets\n' });

    await expect(readChangesetFiles({ cwd: repo.dir })).resolves.toEqual([]);
  });

  it('throws for an invalid changeset', async () => {
    await using repo = await createRepository({ ...singlePackageFiles(), '.changeset/broken.md': '' });

    await expect(readChangesetFiles({ cwd: repo.dir })).rejects.toThrow('file is empty');
  });

  it('throws without a .changeset directory', async () => {
    await using repo = await createRepository({ 'package.json': '{ "name": "single", "version": "1.0.0" }\n' });

    await expect(readChangesetFiles({ cwd: repo.dir })).rejects.toThrow('no .changeset directory');
  });

  it('reads only changesets added or changed since the merge base', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/on-main.md': changeset({ a: 'patch' }),
      '.changeset/changed.md': changeset({ a: 'patch' }),
    });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', {
      '.changeset/added.md': changeset({ b: 'minor' }),
      '.changeset/changed.md': changeset({ a: 'minor' }),
    });
    await repo.git(['switch', '--quiet', 'main']);
    await repo.commit('later on main', { '.changeset/later-on-main.md': changeset({ b: 'patch' }) });
    await repo.git(['switch', '--quiet', 'feature']);

    const files = await readChangesetFiles({ cwd: repo.dir, since: 'main' });

    expect(files.map(({ file }) => file)).toEqual(['.changeset/added.md', '.changeset/changed.md']);
  });

  it('parses only the changed files with since, with the rules of @changesets/read', async () => {
    await using repo = await createRepository({ ...monorepoFiles(), '.changeset/broken-on-main.md': '' });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', {
      '.changeset/README.md': '# Changesets\n',
      '.changeset/added.md': changeset({ a: 'patch' }),
      '.changeset/pre/added-pre.md': changeset({ b: 'patch' }),
    });

    const files = await readChangesetFiles({ cwd: repo.dir, since: 'main' });

    expect(files.map(({ id, file }) => [id, file])).toEqual([
      ['added', '.changeset/added.md'],
      ['pre/added-pre', '.changeset/pre/added-pre.md'],
    ]);
  });

  it('ignores changed .changeset directories outside the root with since', async () => {
    await using repo = await createRepository({ ...monorepoFiles(), '.changeset/fix.md': changeset({ a: 'patch' }) });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', {
      'packages/a/fixtures/.changeset/fix.md': changeset({ a: 'major' }),
      'packages/a/fixtures/.changeset/nested.md': changeset({ a: 'major' }),
    });

    await expect(readChangesetFiles({ cwd: repo.dir, since: 'main' })).resolves.toEqual([]);
    await expect(getChangesetStatus({ cwd: repo.dir, since: 'main' })).resolves.toMatchObject({ files: [], added: [] });
  });

  it('keeps the index of the caller with ref and since in a Git hook', async () => {
    await using repo = await createRepository(monorepoFiles());
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { '.changeset/feature.md': changeset({ b: 'minor' }) });
    // A staged removal: read through this index, the changeset would be untracked and left out.
    await repo.git(['rm', '--quiet', '--cached', '.changeset/feature.md']);
    vi.stubEnv('GIT_INDEX_FILE', repo.path('.git/index'));

    const files = await readChangesetFiles({ cwd: repo.dir, ref: 'HEAD', since: 'main' });

    vi.stubEnv('GIT_INDEX_FILE', undefined);
    expect(files.map(file => file.file)).toEqual(['.changeset/feature.md']);
    await expect(repo.git(['diff', '--cached', '--name-only'])).resolves.toBe('.changeset/feature.md');
  });

  it('throws a MissingHistoryError in a shallow clone without the merge base', async () => {
    await using origin = await createRepository(monorepoFiles());
    await origin.git(['switch', '--quiet', '--create', 'feature']);
    await origin.commit('feature', { '.changeset/added.md': changeset({ a: 'patch' }) });
    await origin.git(['switch', '--quiet', 'main']);
    await origin.commit('main', { 'packages/b/index.js': 'export const b = 2;\n' });
    await using clone = await cloneGitFixture(`file://${origin.dir}`, {
      args: ['--depth=1', '--no-single-branch', '--branch=feature'],
    });

    const rejection = await readChangesetFiles({ cwd: clone.dir, since: 'origin/main' }).catch(
      (error: unknown) => error,
    );

    expect(rejection).toBeInstanceOf(MissingHistoryError);
    expect(rejection).toMatchObject({ ref: 'origin/main', message: containing('fetch-depth: 0') });
    expect(rejection).toHaveProperty('cause.reason', 'missing-history');
  });

  it('reads the changesets at a ref with ref', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/on-main.md': changeset({ a: 'patch' }),
    });
    await repo.git(['switch', '--quiet', '--create', 'feature']);
    await repo.commit('feature', { '.changeset/feature.md': changeset({ b: 'minor' }) });
    await repo.git(['switch', '--quiet', 'main']);

    const all = await readChangesetFiles({ cwd: repo.path('packages/a'), ref: 'feature' });
    const added = await readChangesetFiles({ cwd: repo.dir, ref: 'feature', since: 'main' });

    expect(all.map(file => file.file)).toEqual(['.changeset/feature.md', '.changeset/on-main.md']);
    expect(added.map(file => file.file)).toEqual(['.changeset/feature.md']);
  });

  it('throws a MissingHistoryError in a shallow clone without the ref', async () => {
    await using origin = await createRepository(monorepoFiles());
    await using clone = await cloneGitFixture(`file://${origin.dir}`, { args: ['--depth=1'] });

    await expect(readChangesetFiles({ cwd: clone.dir, since: 'origin/missing' })).rejects.toBeInstanceOf(
      MissingHistoryError,
    );
  });

  it('throws for an unknown ref in a complete history', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(readChangesetFiles({ cwd: repo.dir, since: 'missing' })).rejects.toThrow(
      'Cannot resolve the Git ref "missing" to a commit.',
    );
    await expect(readChangesetFiles({ cwd: repo.dir, since: '--output=x' })).rejects.toThrow(
      'Cannot resolve the Git ref',
    );
  });

  it('throws for a ref without common history', async () => {
    await using repo = await createRepository(monorepoFiles());
    await repo.git(['switch', '--quiet', '--orphan', 'other']);
    await repo.commit('other', singlePackageFiles());

    await expect(readChangesetFiles({ cwd: repo.dir, since: 'main' })).rejects.toThrow('no history in common');
  });
});
