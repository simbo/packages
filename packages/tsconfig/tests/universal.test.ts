import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import typescript from 'typescript';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const universalConfigPath = resolve(import.meta.dirname, '../configs/tsconfig.universal.json');

describe('tsconfig universal', () => {
  let root: string;

  /**
   * Type-checks a source file in a project that extends the universal configuration.
   *
   * @param source - The content of the source file.
   * @returns The diagnostic messages.
   */
  const typeCheck = async (source: string): Promise<string[]> => {
    await writeFile(
      join(root, 'tsconfig.json'),
      JSON.stringify({ extends: universalConfigPath, include: ['index.ts'], compilerOptions: { noEmit: true } }),
    );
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
    root = await realpath(await mkdtemp(join(tmpdir(), 'tsconfig-universal-')));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('provides the web platform APIs that Node.js and browsers share', async () => {
    const diagnostics = await typeCheck(
      [
        'const url = new URL("https://example.com");',
        'const bytes = new TextEncoder().encode(url.href);',
        'const controller = new AbortController();',
        'const timer = setTimeout(() => controller.abort(), 10);',
        'clearTimeout(timer);',
        'console.log(bytes, structuredClone({ a: 1 }), crypto.randomUUID());',
        'export const response: Promise<Response> = fetch(url, { signal: controller.signal });',
        'export const stream = new ReadableStream<Uint8Array>();',
      ].join('\n'),
    );
    expect(diagnostics).toEqual([]);
  });

  it.each([
    ['DOM', 'document.title'],
    ['DOM', 'window.location'],
    ['DOM', 'localStorage.getItem("a")'],
    ['Node.js', 'process.cwd()'],
    ['Node.js', 'Buffer.from("a")'],
  ])('does not provide the %s API %s', async (_, expression) => {
    const diagnostics = await typeCheck(`export const value = ${expression};\n`);
    expect(diagnostics).toEqual([expect.stringMatching(/^Cannot find name '\w+'\./)]);
  });
});
