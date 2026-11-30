// eslint-disable-next-line n/no-extraneous-import
import { defineConfig } from 'eslint/config';

import { eslintJsConfigs } from '../src/configs/eslint-js-configs.js';

export default defineConfig({
  extends: [eslintJsConfigs.node.recommended],
}) as unknown;
