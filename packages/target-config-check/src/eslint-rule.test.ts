import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { checkEslintConfig } from './eslint-rule.js';
import type { Target } from './target-config-check.types.js';
import { TargetConfigFileError } from './target-config-file-error.js';

describe('checkEslintConfig()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  const messages = async (target: Target, files: Record<string, string>, name?: string): Promise<string[]> => {
    await fixture.write(files);
    return (await checkEslintConfig(fixture.root, target, name)).map(({ file, message }) => `${file}: ${message}`);
  };

  it.each([
    [
      'a renamed import',
      "import { configs as simbo } from '@simbo/eslint-config';\nexport default simbo.node.recommended;",
    ],
    [
      'a namespace import',
      "import * as simbo from '@simbo/eslint-config';\nexport default simbo.configs.node.recommended;",
    ],
    [
      'element access on a namespace import',
      "import * as simbo from '@simbo/eslint-config';\nexport default simbo['configs'].node.recommended;",
    ],
    [
      'a sub-path import',
      "import { unicornConfigs } from '@simbo/eslint-config/unicorn';\nexport default unicornConfigs['node'].recommended;",
    ],
    [
      'a dynamic import',
      "const { configs } = await import('@simbo/eslint-config');\nexport default configs.node.recommended;",
    ],
  ])('finds the configurations through %s', async (_, text) => {
    await expect(messages('node', { 'eslint.config.ts': text })).resolves.toEqual([]);
  });

  it('finds the configurations through require() in a CommonJS configuration', async () => {
    await expect(
      messages('browser', {
        'eslint.config.cjs':
          "const { configs } = require('@simbo/eslint-config');\nmodule.exports = configs.browser.recommended;",
      }),
    ).resolves.toEqual([]);
  });

  it('ignores comments, strings, other libraries, and the globals', async () => {
    await expect(
      messages('universal', {
        'eslint.config.ts': [
          "import { configs, globals } from '@simbo/eslint-config';",
          "import { otherConfigs } from 'eslint-plugin-other';",
          '// configs.node.recommended',
          "const text = 'configs.browser';",
          'export default [configs.universal.recommended, otherConfigs.node, globals.node];',
        ].join('\n'),
      }),
    ).resolves.toEqual([]);
  });

  it('reports a configuration without the shared configurations', async () => {
    await expect(
      messages('node', {
        'eslint.config.js': "import js from '@eslint/js';\nexport default [js.configs.recommended];",
      }),
    ).resolves.toEqual(['eslint.config.js: must use only the node configurations of @simbo/eslint-config']);
  });

  it('reports configurations of another target', async () => {
    await expect(
      messages('browser', {
        'eslint.config.mjs':
          "import { configs } from '@simbo/eslint-config';\nexport default configs.universal.recommended;",
      }),
    ).resolves.toEqual([
      'eslint.config.mjs: must use only the browser configurations of @simbo/eslint-config (found universal)',
    ]);
  });

  it('checks the first configuration file in the order of ESLint', async () => {
    await expect(
      messages('node', {
        'eslint.config.js':
          "import { configs } from '@simbo/eslint-config';\nexport default configs.browser.recommended;",
        'eslint.config.ts': "import { configs } from '@simbo/eslint-config';\nexport default configs.node.recommended;",
      }),
    ).resolves.toEqual([
      'eslint.config.js: must use only the node configurations of @simbo/eslint-config (found browser)',
    ]);
  });

  it('accepts relative imports in @simbo/eslint-config itself', async () => {
    const files = {
      'eslint.config.ts': "import { configs } from './src/index.js';\nexport default configs.node.recommended;",
    };
    await expect(messages('node', files, '@simbo/eslint-config')).resolves.toEqual([]);
    await expect(messages('node', files, 'other')).resolves.toHaveLength(1);
  });

  it('skips a package without a configuration', async () => {
    await expect(messages('node', {})).resolves.toEqual([]);
  });

  it('throws for a configuration with syntax errors', async () => {
    await fixture.write({ 'eslint.config.ts': 'export default [' });
    await expect(checkEslintConfig(fixture.root, 'node')).rejects.toThrow(TargetConfigFileError);
  });
});
