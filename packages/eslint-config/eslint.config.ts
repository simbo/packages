import { defineConfig, globalIgnores } from 'eslint/config';

import { configs, globals } from './src/index.js';

export default defineConfig([
  // The runtime test lints these mocks and expects their violations to be reported.
  globalIgnores(['dist/', 'coverage/', 'mocks/no-sync.ts', 'mocks/universal.ts', 'mocks/json-imports.*']),
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
        allowDefaultProject: ['*.js', '.*.js'],
      },
    },
    extends: [configs.node.recommended],
  },
  {
    files: ['mocks/**/*.ts', 'mocks/**/*.js'],
    rules: {
      'n/no-unpublished-import': 'off',
    },
  },
]) as unknown;
