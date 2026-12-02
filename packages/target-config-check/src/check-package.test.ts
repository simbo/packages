import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { browserslist, configurations, createFixture, engines, type Fixture } from '../tests/fixture.js';

import { checkPackage } from './check-package.js';

describe('checkPackage()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  const check = async (files: Record<string, string | object>): ReturnType<typeof checkPackage> => {
    await fixture.write(files);
    return checkPackage(fixture.root);
  };

  it.each([
    ['node', { engines, sideEffects: false }],
    ['universal', { engines, browserslist, sideEffects: false }],
    ['browser', { browserslist, sideEffects: false }],
  ] as const)('accepts a %s package with matching configurations', async (target, manifest) => {
    await expect(check({ 'package.json': { name: 'a', ...manifest }, ...configurations(target) })).resolves.toEqual({
      workspace: { path: '.', name: 'a', target, skipped: false },
      findings: [],
    });
  });

  it('accepts a browser package with any Vitest environment', async () => {
    const { findings } = await check({
      'package.json': { browserslist, sideEffects: false },
      ...configurations('browser', 'happy-dom'),
    });
    expect(findings).toEqual([]);
  });

  it('skips configuration files that a package does not have', async () => {
    const { findings } = await check({ 'package.json': { engines, sideEffects: false } });
    expect(findings).toEqual([]);
  });

  it('reports a public package without a target', async () => {
    await expect(check({ 'package.json': { name: 'a' } })).resolves.toEqual({
      workspace: { path: '.', name: 'a', target: undefined, skipped: false },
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

  it('skips a private package without a target', async () => {
    await expect(check({ 'package.json': { private: true }, ...configurations('browser') })).resolves.toEqual({
      workspace: { path: '.', name: undefined, skipped: true },
      findings: [],
    });
  });

  it('reports configurations of another target', async () => {
    const { findings } = await check({
      'package.json': { engines, browserslist, sideEffects: false },
      ...configurations('node', 'jsdom'),
      'tsconfig.build.json': { extends: '@simbo/tsconfig/browser' },
    });
    expect(findings.map(({ file, rule }) => `${rule} ${file}`)).toEqual([
      'tsconfig tsconfig.json',
      'tsconfig tsconfig.build.json',
      'eslint eslint.config.ts',
      'vitest vitest.config.ts',
    ]);
  });

  it('reports mixed and missing configurations', async () => {
    const { findings } = await check({
      'package.json': { engines, sideEffects: false },
      'tsconfig.json': { extends: '@simbo/tsconfig/base' },
      'eslint.config.ts': [
        "import { configs, unicornConfigs } from '@simbo/eslint-config';",
        'export default [...configs.node.recommended, ...unicornConfigs.browser.recommended];',
      ].join('\n'),
      'vitest.config.ts': 'export default defineConfig({ test: {} });\n',
    });
    expect(findings.map(({ message }) => message)).toEqual([
      'must extend @simbo/tsconfig/node',
      'must use only the node configurations of @simbo/eslint-config (found node, browser)',
      "must set `environment: 'node'` for the node target",
    ]);
  });

  it.each([
    ['node', { engines }],
    ['universal', { engines, browserslist }],
    ['browser', { browserslist }],
  ])('reports a public %s package without sideEffects', async (_, manifest) => {
    const { findings } = await check({ 'package.json': manifest });
    expect(findings).toEqual([
      {
        workspace: '.',
        file: 'package.json',
        rule: 'side-effects',
        message: '`sideEffects` must be declared for a public package',
      },
    ]);
  });

  it.each([true, ['*.css']])('accepts sideEffects %j for a browser package that ships CSS', async sideEffects => {
    const { findings } = await check({ 'package.json': { browserslist, sideEffects } });
    expect(findings).toEqual([]);
  });

  it('does not require sideEffects for a private package', async () => {
    const { findings } = await check({ 'package.json': { private: true, engines } });
    expect(findings).toEqual([]);
  });

  it('uses the given workspace path', async () => {
    await fixture.write({ 'package.json': { name: 'a' } });
    const { workspace, findings } = await checkPackage(fixture.root, 'packages/a');
    expect(workspace.path).toBe('packages/a');
    expect(findings[0]?.workspace).toBe('packages/a');
  });
});
