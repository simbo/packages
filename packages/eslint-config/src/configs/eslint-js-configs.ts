import eslintJs from '@eslint/js';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

import type { ConfigsRecord } from '../configs-record.interface.js';
import { noRestrictedGlobalsRule } from '../utils/no-restricted-globals-rule.js';

// Match `type: 'json'` and the `with` option of `import()`, with the keys
// written as identifiers or strings.
const jsonTypeAttribute = ":matches([key.name='type'], [key.value='type'])[value.value='json']";
const withKey = ":matches([key.name='with'], [key.value='with'])";

const rules: Linter.RulesRecord = {
  'arrow-body-style': ['error', 'as-needed'],
  complexity: ['error', { max: 12 }],
  curly: ['error', 'multi-line'],
  'default-case': 'error',
  'no-console': 'error',
  'no-duplicate-imports': 'error',
  'no-irregular-whitespace': ['error', { skipStrings: true }],
  // JSON modules are standard only with the `type: 'json'` import attribute,
  // even where a bundler or TypeScript would resolve them without it.
  // Type-only imports and exports are erased and cannot have attributes.
  'no-restricted-syntax': [
    'error',
    {
      selector: `:matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration):not([importKind='type'], [exportKind='type'])[source.value=/\\.json$/]:not(:has(ImportAttribute${jsonTypeAttribute}))`,
      message: "Import JSON modules with the import attribute `with { type: 'json' }`.",
    },
    {
      selector: `ImportExpression[source.value=/\\.json$/]:not(:has(Property${withKey} > ObjectExpression > Property${jsonTypeAttribute}))`,
      message: "Import JSON modules with the import attribute `{ with: { type: 'json' } }`.",
    },
  ],
  'prefer-template': 'error',
  'unicode-bom': ['error', 'never'],
};

const recommendedNode = defineConfig({
  extends: [eslintJs.configs.recommended],
  rules: {
    ...rules,
    ...noRestrictedGlobalsRule(globals.node, ['console']),
  },
});

const recommendedBrowser = defineConfig({
  extends: [eslintJs.configs.recommended],
  rules: {
    ...rules,
    ...noRestrictedGlobalsRule(globals.browser, ['console']),
  },
});

// Code for Node.js and browsers may use neither Node.js nor browser globals,
// and no globals that only exist in web workers, such as `importScripts`.
const recommendedUniversal = defineConfig({
  extends: [eslintJs.configs.recommended],
  rules: {
    ...rules,
    ...noRestrictedGlobalsRule({ ...globals.node, ...globals.browser, ...globals.worker }, ['console']),
    'no-restricted-imports': [
      'error',
      { patterns: [{ group: ['node:*'], message: 'Node.js modules are not available in browsers.' }] },
    ],
  },
});

/**
 * Shared ESLint configurations based on `@eslint/js` configurations.
 *
 * @see {@link https://eslint.org/ Website}
 * @see {@link https://www.npmjs.com/package/@eslint/js Configs}
 * @see {@link https://eslint.org/docs/latest/rules/ Rules}
 */
export const eslintJsConfigs: ConfigsRecord = {
  /**
   * ESLint configurations for Node.js projects based on `@eslint/js`.
   */
  node: {
    /**
     * A recommended ESLint configuration for Node.js projects based on `@eslint/js`.
     */
    recommended: recommendedNode,
  },

  /**
   * ESLint configurations for browser projects based on `@eslint/js`.
   */
  browser: {
    /**
     * A recommended ESLint configuration for browser projects based on `@eslint/js`.
     */
    recommended: recommendedBrowser,
  },

  /**
   * ESLint configurations for universal projects based on `@eslint/js`.
   */
  universal: {
    /**
     * A recommended ESLint configuration for universal projects based on `@eslint/js`.
     */
    recommended: recommendedUniversal,
  },
};
