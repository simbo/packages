import { resolve } from 'node:path';

import typescript from 'typescript';
import { describe, expect, it } from 'vitest';

describe('tsconfig base', () => {
  it.each(['base', 'node', 'browser', 'universal', 'vite'])(
    'leaves JSX to the project in the %s configuration',
    name => {
      const configPath = resolve(import.meta.dirname, `../configs/tsconfig.${name}.json`);
      const { config } = typescript.readConfigFile(configPath, (path: string) => typescript.sys.readFile(path));
      const { options } = typescript.parseJsonConfigFileContent(
        config,
        typescript.sys,
        resolve(import.meta.dirname, '..'),
      );

      expect(options.jsx).toBeUndefined();
    },
  );
});
