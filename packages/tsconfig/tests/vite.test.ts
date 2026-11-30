import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import typescript from 'typescript';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const viteConfigPath = resolve(import.meta.dirname, '../configs/tsconfig.vite.json');

describe('tsconfig vite', () => {
  let root: string;

  beforeEach(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'tsconfig-vite-')));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('resolves the options for Vite on top of the browser configuration', async () => {
    const configPath = join(root, 'tsconfig.json');
    await writeFile(configPath, JSON.stringify({ extends: viteConfigPath, files: [] }));
    const { config } = typescript.readConfigFile(configPath, (path: string) => typescript.sys.readFile(path));
    const { options, errors } = typescript.parseJsonConfigFileContent(config, typescript.sys, root);

    expect(errors).toEqual([]);
    expect(options).toMatchObject({
      isolatedModules: true,
      verbatimModuleSyntax: true,
      noEmit: true,
      allowImportingTsExtensions: true,
      resolveJsonModule: false,
      types: ['vite/client'],
      moduleResolution: typescript.ModuleResolutionKind.Bundler,
      target: typescript.ScriptTarget.ES2024,
      strict: true,
    });
  });
});
