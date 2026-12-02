import { join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { configurations, createFixture, engines, inside, type Fixture } from '../tests/fixture.js';

import { targetConfigCheck } from './target-config-check.js';

describe('targetConfigCheck()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('checks the root and all workspaces of a monorepo, private ones included', async () => {
    await fixture.write({
      'package.json': { name: 'root', private: true, engines },
      'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      ...configurations('node'),
      'packages/a/package.json': { name: '@scope/a', version: '1.0.0', engines, sideEffects: false },
      'packages/b/package.json': { name: '@scope/b', version: '1.0.0', browserslist: ['defaults'], sideEffects: false },
      'packages/meta/package.json': { name: 'meta', version: '1.0.0', private: true },
      'packages/site/package.json': { name: 'site', version: '1.0.0', private: true, engines },
      ...inside('packages/site', configurations('browser')),
    });

    const result = await targetConfigCheck({ workingDir: join(fixture.root, 'packages/a') });

    expect(result.root).toBe(fixture.root);
    expect(result.workspaces).toEqual([
      { path: '.', name: 'root', target: 'node', skipped: false },
      { path: 'packages/a', name: '@scope/a', target: 'node', skipped: false },
      { path: 'packages/b', name: '@scope/b', target: 'browser', skipped: false },
      { path: 'packages/meta', name: 'meta', skipped: true },
      { path: 'packages/site', name: 'site', target: 'node', skipped: false },
    ]);
    expect(result.findings.map(({ workspace, file, rule }) => `${workspace} ${file} ${rule}`)).toEqual([
      'packages/b package.json browserslist',
      'packages/site tsconfig.json tsconfig',
      'packages/site tsconfig.build.json tsconfig',
      'packages/site eslint.config.ts eslint',
    ]);
  });

  it('checks a single package in the working directory', async () => {
    await fixture.write({ 'package.json': { name: 'single' }, ...configurations('node') });

    await expect(targetConfigCheck({ workingDir: fixture.root })).resolves.toEqual({
      root: fixture.root,
      workspaces: [{ path: '.', name: 'single', target: undefined, skipped: false }],
      findings: [
        {
          workspace: '.',
          file: 'package.json',
          rule: 'target',
          message: 'declares neither `engines.node` nor `browserslist`',
        },
      ],
    });
  });

  it('checks the nearest package above the working directory', async () => {
    await fixture.write({
      'package.json': { name: 'single', engines, sideEffects: false },
      ...configurations('node'),
      'src/index.ts': '',
    });

    const result = await targetConfigCheck({ workingDir: join(fixture.root, 'src') });

    expect(result.root).toBe(fixture.root);
    expect(result.workspaces).toEqual([{ path: '.', name: 'single', target: 'node', skipped: false }]);
    expect(result.findings).toEqual([]);
  });

  it('rejects invalid options', async () => {
    await expect(targetConfigCheck({ workingDir: '' })).rejects.toHaveProperty('name', 'ZodValidationError');
  });

  it('accepts the packages of this repository', async () => {
    const { workspaces, findings } = await targetConfigCheck({ workingDir: resolve(import.meta.dirname, '../../..') });
    expect(workspaces.length).toBeGreaterThan(40);
    expect(findings).toEqual([]);
  });
});
