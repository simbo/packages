import { afterEach, describe, expect, it, vi } from 'vitest';

import { changeset, createRepository, monorepoFiles } from '../tests/repository.js';

import { InvalidChangesetsError } from './errors.js';
import { getReleasePlan } from './get-release-plan.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getReleasePlan()', () => {
  it('returns the releases and the pending changesets', async () => {
    await using repo = await createRepository({
      ...monorepoFiles({ ignore: ['b'] }),
      '.changeset/major-a.md': changeset({ a: 'major' }),
      '.changeset/ignored-b.md': changeset({ b: 'patch' }),
    });

    await expect(getReleasePlan({ cwd: repo.dir })).resolves.toEqual({
      rootDir: repo.dir,
      releases: [
        {
          name: 'a',
          dir: 'packages/a',
          type: 'major',
          oldVersion: '1.0.0',
          newVersion: '2.0.0',
          private: false,
          changesets: ['.changeset/major-a.md'],
        },
      ],
      pending: ['.changeset/major-a.md'],
    });
  });

  it('returns the root with .changeset/ when called from a package', async () => {
    await using repo = await createRepository(monorepoFiles());

    await expect(getReleasePlan({ cwd: repo.path('packages/a') })).resolves.toEqual({
      rootDir: repo.dir,
      releases: [],
      pending: [],
    });
  });

  it('throws an InvalidChangesetsError with all problems', async () => {
    await using repo = await createRepository({
      ...monorepoFiles(),
      '.changeset/empty-file.md': '',
      '.changeset/unknown-package.md': changeset({ missing: 'patch' }),
      '.changeset/valid.md': changeset({ a: 'patch' }),
    });

    const rejection = await getReleasePlan({ cwd: repo.dir }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(InvalidChangesetsError);
    expect(rejection).toMatchObject({ rootDir: repo.dir });
    expect((rejection as InvalidChangesetsError).problems.map(({ file }) => file)).toEqual([
      '.changeset/empty-file.md',
      '.changeset/unknown-package.md',
    ]);
    expect((rejection as Error).message).toMatch(/^Invalid changesets:\n\.changeset\/empty-file\.md: /);
  });
});
