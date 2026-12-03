import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, rejection, type Fixture } from '../tests/fixture.js';

import { getReleaseWorkspace } from './get-release-workspace.js';
import { IdentityMismatchError, WorkspaceNotFoundError } from './package-archive-error.js';

describe('getReleaseWorkspace()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
    await fixture.write({
      'package.json': { name: 'root', private: true },
      'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      'packages/name/package.json': { name: '@scope/name', version: '1.2.3' },
      'packages/site/package.json': { name: 'site', version: '0.1.0', private: true },
    });
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('returns the workspace of a package', async () => {
    await expect(getReleaseWorkspace({ name: '@scope/name', version: '1.2.3' }, fixture.root)).resolves.toEqual({
      dir: 'packages/name',
      manifest: { name: '@scope/name', version: '1.2.3' },
      private: false,
    });
  });

  it('returns a private workspace', async () => {
    await expect(getReleaseWorkspace({ name: 'site', version: '0.1.0' }, fixture.root)).resolves.toMatchObject({
      dir: 'packages/site',
      private: true,
    });
  });

  it('returns the directory relative to the given root', async () => {
    await expect(
      getReleaseWorkspace({ name: 'site', version: '0.1.0' }, `${fixture.root}/packages/name`),
    ).resolves.toMatchObject({ dir: '../site' });
  });

  it('rejects another version', async () => {
    const error: unknown = await rejection(
      getReleaseWorkspace({ name: '@scope/name', version: '1.2.4' }, fixture.root),
    );

    expect(error).toBeInstanceOf(IdentityMismatchError);
    expect(error).toMatchObject({ subject: 'workspace', field: 'version', expected: '1.2.4', actual: '1.2.3' });
    expect((error as Error).message).toBe(
      'Identity mismatch: the workspace has the version "1.2.3", expected "1.2.4".',
    );
  });

  it('rejects a missing workspace', async () => {
    const error: unknown = await rejection(getReleaseWorkspace({ name: 'other', version: '1.0.0' }, fixture.root));

    expect(error).toBeInstanceOf(WorkspaceNotFoundError);
    expect(error).toMatchObject({ packageName: 'other' });
    expect((error as Error).message).toBe('No workspace found for "other": Package "other" not found in workspaces.');
  });

  it('rejects a directory outside a monorepo', async () => {
    await fixture.write({ 'pnpm-workspace.yaml': '' });

    await expect(getReleaseWorkspace({ name: 'site', version: '0.1.0' }, fixture.root)).rejects.toThrow(
      WorkspaceNotFoundError,
    );
  });
});
