import { execFile } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

const PKG_ROOT = dirname(import.meta.dirname);
const MOCKS_PATH = resolve(PKG_ROOT, 'mocks');
const ESLINT = resolve(PKG_ROOT, 'node_modules/.bin/eslint');

const execFileAsync = promisify(execFile);

/**
 * A test function to validate the ESLint configs during runtime.
 *
 * @param configName - The name of the config to test.
 * @returns A promise that resolves to the output of the ESLint command.
 */
async function testConfig(configName: string): Promise<string> {
  try {
    const { stdout } = await execFileAsync(ESLINT, ['--config', `eslint-${configName}.config.ts`, 'file.ts'], {
      cwd: MOCKS_PATH,
    });
    return stdout.trim();
  } catch (error) {
    throw new Error(`ESLint failed for ${configName}: ${error as Error}`, { cause: error });
  }
}

/**
 * Lints a mock file that is expected to fail and returns the reported rules and lines.
 *
 * @param configFile - The ESLint config file in the mocks folder.
 * @param file - The mock file to lint.
 * @returns A promise that resolves to the reported rule IDs and lines.
 */
async function lintFailing(configFile: string, file: string): Promise<{ ruleId: string | null; line: number }[]> {
  const result: unknown = await execFileAsync(ESLINT, ['--config', configFile, '--format', 'json', file], {
    cwd: MOCKS_PATH,
  }).catch((error: unknown) => error);
  expect(result).toMatchObject({ code: 1 });
  const [report] = JSON.parse((result as { stdout: string }).stdout) as {
    messages: { ruleId: string | null; line: number }[];
  }[];
  return report.messages.map(({ ruleId, line }) => ({ ruleId, line }));
}

describe(
  'eslint-config runtime test',
  {
    timeout: 30_000,
  },
  () => {
    it('should not fail on using configs.node.recommended', async () => {
      const result = await testConfig('node-recommended');
      expect(result).toBeDefined();
    });

    it('should report sync Node.js APIs unless a disable comment justifies them', async () => {
      const messages = await lintFailing('eslint-node-recommended.config.ts', 'no-sync.ts');
      expect(messages).toEqual([{ ruleId: 'n/no-sync', line: 5 }]);
    });

    it('should not fail on using configs.browser.recommended', async () => {
      const result = await testConfig('browser-recommended');
      expect(result).toBeDefined();
    });

    it('should not fail on using configs.universal.recommended', async () => {
      const result = await testConfig('universal-recommended');
      expect(result).toBeDefined();
    });

    it('should report Node.js, DOM and worker APIs in universal code', async () => {
      const messages = await lintFailing('eslint-universal-recommended.config.ts', 'universal.ts');
      // Type-aware rules also report the unresolved APIs; only the restrictions matter here.
      const restrictions = messages.filter(({ ruleId }) => ruleId?.startsWith('no-restricted-'));
      expect(restrictions).toEqual([
        { ruleId: 'no-restricted-imports', line: 1 },
        { ruleId: 'no-restricted-globals', line: 4 },
        { ruleId: 'no-restricted-globals', line: 5 },
        { ruleId: 'no-restricted-globals', line: 7 },
      ]);
    });

    it.each(['node', 'browser', 'universal'])(
      'should report JSON imports without the JSON import attribute in TypeScript with configs.%s.recommended',
      async environment => {
        const messages = await lintFailing(`eslint-${environment}-recommended.config.ts`, 'json-imports.ts');
        // Other rules also report the mock's unused and unresolved imports.
        const lines = messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax').map(({ line }) => line);
        // Allowed: attributes with quoted keys, type-only imports and exports, other file types and Vite queries.
        expect(lines).toEqual([1, 2, 5, 7, 11, 13, 17, 18, 19]);
      },
    );

    it('should report JSON imports without the JSON import attribute in JavaScript', async () => {
      const messages = await lintFailing('eslint-eslint-js.config.ts', 'json-imports.js');
      const lines = messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax').map(({ line }) => line);
      expect(lines).toEqual([1, 2, 5, 9, 11, 14, 15, 16]);
    });
  },
);
