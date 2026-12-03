import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { resolveRoot } from './resolve-root.js';

describe('resolveRoot()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('resolves the monorepo root from a workspace', async () => {
    await fixture.write('package.json', { name: 'root', version: '0.0.0', private: true });
    await fixture.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');
    await fixture.write('packages/lib/package.json', { name: 'lib', version: '1.0.0' });

    await expect(resolveRoot({ workingDir: join(fixture.root, 'packages/lib') })).resolves.toEqual({
      path: fixture.root,
      monorepo: true,
    });
  });

  it('resolves the nearest package outside a monorepo', async () => {
    await fixture.write('package.json', { name: 'single', version: '1.0.0' });
    await fixture.write('src/index.ts', '');

    await expect(resolveRoot({ workingDir: join(fixture.root, 'src') })).resolves.toEqual({
      path: fixture.root,
      monorepo: false,
    });
  });

  it('returns undefined without a package', async () => {
    await expect(resolveRoot({ workingDir: fixture.root })).resolves.toBeUndefined();
  });
});
