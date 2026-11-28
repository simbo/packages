// eslint-disable-next-line n/no-extraneous-import
import { defineConfig } from 'eslint/config';

import { configs, globals } from '../src/index.js';

export default defineConfig({
  languageOptions: {
    globals: { ...globals['shared-node-browser'] },
    parserOptions: {
      project: ['./tsconfig.universal.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
  extends: [configs.universal.recommended],
}) as unknown;
