import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import typescript from 'typescript';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('tsconfig ECMAScript APIs', () => {
  let root: string;

  /**
   * Type-checks a source file in a project that extends a configuration.
   *
   * @param name - The name of the configuration.
   * @param source - The content of the source file.
   * @returns The diagnostic messages.
   */
  const typeCheck = async (name: string, source: string): Promise<string[]> => {
    const extendsPath = resolve(import.meta.dirname, `../configs/tsconfig.${name}.json`);
    await writeFile(
      join(root, 'tsconfig.json'),
      JSON.stringify({ extends: extendsPath, include: ['index.ts'], compilerOptions: { noEmit: true } }),
    );
    await writeFile(join(root, 'package.json'), JSON.stringify({ type: 'module' }));
    await writeFile(join(root, 'data.json'), '{ "a": 1 }');
    await writeFile(join(root, 'index.ts'), source);
    const configPath = join(root, 'tsconfig.json');
    const { config } = typescript.readConfigFile(configPath, (path: string) => typescript.sys.readFile(path));
    const parsed = typescript.parseJsonConfigFileContent(config, typescript.sys, root);
    expect(parsed.errors).toEqual([]);
    const program = typescript.createProgram(parsed.fileNames, parsed.options);
    return typescript
      .getPreEmitDiagnostics(program)
      .map(diagnostic => typescript.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  };

  beforeEach(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'tsconfig-ecmascript-')));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it.each(['browser', 'universal', 'node'])(
    'provides the widely available APIs in the %s configuration',
    async name => {
      const diagnostics = await typeCheck(
        name,
        [
          'export const groups = Object.groupBy([1, 2], n => (n % 2 ? "odd" : "even"));',
          'export const sorted = [2, 1].toSorted();',
          'export const { promise } = Promise.withResolvers<number>();',
          'export const wellFormed = "a".isWellFormed();',
          'export const range = new Intl.NumberFormat().formatRange(1, 2);',
        ].join('\n'),
      );
      expect(diagnostics).toEqual([]);
    },
  );

  it.each(['browser', 'universal'])(
    'does not provide the APIs that are not widely available in the %s configuration',
    async name => {
      const diagnostics = await typeCheck(
        name,
        [
          'export const resizable = new ArrayBuffer(8).resizable;',
          'export const waitAsync = Atomics.waitAsync;',
          'export const union = new Set([1]).union(new Set([2]));',
          'export const value = Promise.try(() => 1);',
          "import data from './data.json' with { type: 'json' };",
          'export const json: unknown = data;',
        ].join('\n'),
      );
      expect(diagnostics).toEqual([
        expect.stringMatching(/^Property 'resizable' does not exist/),
        expect.stringMatching(/^Property 'waitAsync' does not exist/),
        expect.stringMatching(/^Property 'union' does not exist/),
        expect.stringMatching(/^Property 'try' does not exist/),
        expect.stringContaining("Consider using '--resolveJsonModule'"),
      ]);
    },
  );

  it('provides the ES2025 APIs and JSON modules in the node configuration', async () => {
    const diagnostics = await typeCheck(
      'node',
      [
        'export const union = new Set([1]).union(new Set([2]));',
        'export const value = Promise.try(() => 1);',
        'export const doubled = Iterator.from([1]).map(n => n * 2).toArray();',
        "import data from './data.json' with { type: 'json' };",
        'export const a: number = data.a;',
      ].join('\n'),
    );
    expect(diagnostics).toEqual([]);
  });

  it('requires the import attribute for JSON modules in the node configuration', async () => {
    const diagnostics = await typeCheck('node', "import data from './data.json';\nexport const a: number = data.a;\n");
    expect(diagnostics).toEqual([expect.stringContaining('\'type: "json"\' import attribute')]);
  });
});
