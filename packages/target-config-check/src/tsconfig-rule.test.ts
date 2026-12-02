import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import type { Target } from './target-config-check.types.js';
import { TargetConfigFileError } from './target-config-file-error.js';
import { checkTsconfigs } from './tsconfig-rule.js';

describe('checkTsconfigs()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  const messages = async (target: Target, files: Record<string, string | object>): Promise<string[]> => {
    await fixture.write(files);
    return (await checkTsconfigs(fixture.root, target)).map(({ file, message }) => `${file}: ${message}`);
  };

  it.each(['vite', 'vue'])('accepts a browser package with the %s preset', async preset => {
    await expect(messages('browser', { 'tsconfig.json': { extends: `@simbo/tsconfig/${preset}` } })).resolves.toEqual(
      [],
    );
  });

  it('accepts the preset in an extends array with other configurations', async () => {
    await expect(
      messages('node', {
        'tsconfig.json': { extends: ['@simbo/tsconfig/base', '@simbo/tsconfig/node', './tsconfig.paths.json'] },
        'tsconfig.paths.json': { compilerOptions: { paths: {} } },
      }),
    ).resolves.toEqual([]);
  });

  it('reports a preset based on the browser preset in a universal package', async () => {
    await expect(messages('universal', { 'tsconfig.json': { extends: '@simbo/tsconfig/vue' } })).resolves.toEqual([
      'tsconfig.json: must extend @simbo/tsconfig/universal (found @simbo/tsconfig/browser)',
    ]);
  });

  it('follows relative extends into local configurations', async () => {
    await expect(
      messages('node', {
        'tsconfig.json': { extends: './config/tsconfig.shared' },
        'config/tsconfig.shared.json': { extends: '../shared/tsconfig.json' },
        'shared/tsconfig.json': { extends: '@simbo/tsconfig/browser' },
      }),
    ).resolves.toEqual(['tsconfig.json: must extend @simbo/tsconfig/node (found @simbo/tsconfig/browser)']);
  });

  it('reports presets of several targets', async () => {
    await expect(
      messages('browser', { 'tsconfig.build.json': { extends: ['@simbo/tsconfig/node', '@simbo/tsconfig/browser'] } }),
    ).resolves.toEqual([
      'tsconfig.build.json: must extend @simbo/tsconfig/browser or a preset based on it (found @simbo/tsconfig/node, @simbo/tsconfig/browser)',
    ]);
  });

  it.each([
    ['the base preset alone', { extends: '@simbo/tsconfig/base' }],
    ['no extends', { compilerOptions: { strict: true } }],
  ])('reports %s', async (_, tsconfig) => {
    await expect(messages('node', { 'tsconfig.json': tsconfig })).resolves.toEqual([
      'tsconfig.json: must extend @simbo/tsconfig/node',
    ]);
  });

  it('reports a package without the installed presets', async () => {
    await fixture.write({ 'node_modules/@simbo/tsconfig/package.json': { name: '@simbo/tsconfig', exports: {} } });
    await expect(messages('node', { 'tsconfig.json': { compilerOptions: {} } })).resolves.toEqual([
      'tsconfig.json: must extend @simbo/tsconfig/node',
    ]);
  });

  it.each([
    ['an unknown preset', { extends: '@simbo/tsconfig/react' }, "File '@simbo/tsconfig/react' not found."],
    ['a missing local configuration', { extends: './missing.json' }, 'Cannot read file'],
  ])('throws for %s', async (_, tsconfig, reason) => {
    await fixture.write({ 'tsconfig.json': tsconfig });
    const path = join(fixture.root, 'tsconfig.json');
    const error = checkTsconfigs(fixture.root, 'node');
    await expect(error).rejects.toThrow(TargetConfigFileError);
    await expect(error).rejects.toThrow(`Invalid TypeScript configuration ${path}: ${reason}`);
  });

  it('throws for invalid JSON', async () => {
    await fixture.write({ 'tsconfig.json': '{ "extends": ' });
    await expect(checkTsconfigs(fixture.root, 'node')).rejects.toThrow(TargetConfigFileError);
  });
});
