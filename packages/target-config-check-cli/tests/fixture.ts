import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { TargetConfigCheckResult } from '@simbo/target-config-check';

/**
 * A temporary directory for a test.
 */
export interface Fixture {
  /**
   * The absolute path of the directory.
   */
  root: string;

  /**
   * Writes files, creating their directories; objects are written as JSON.
   */
  write: (files: Record<string, string | object>) => Promise<void>;

  /**
   * Removes the directory.
   */
  cleanup: () => Promise<void>;
}

/**
 * Creates a temporary directory outside the repository.
 *
 * @returns The fixture.
 */
export async function createFixture(): Promise<Fixture> {
  const directory = await mkdtemp(join(tmpdir(), 'target-config-check-cli-'));
  const root = await realpath(directory);
  return {
    root,
    write: async files => {
      for (const [path, content] of Object.entries(files)) {
        const file = join(root, path);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, undefined, 2));
      }
    },
    cleanup: async () => rm(root, { recursive: true, force: true }),
  };
}

/**
 * A result with a skipped package and findings in two packages.
 */
export const RESULT: TargetConfigCheckResult = {
  root: '/repo',
  workspaces: [
    { path: '.', name: 'root', target: 'node', skipped: false },
    { path: 'packages/a', name: 'a', target: 'universal', skipped: false },
    { path: 'packages/b', name: 'b', target: 'browser', skipped: false },
    { path: 'packages/meta', name: 'meta', skipped: true },
  ],
  findings: [
    {
      workspace: 'packages/a',
      file: 'tsconfig.json',
      rule: 'tsconfig',
      message: 'must extend @simbo/tsconfig/universal (found @simbo/tsconfig/node)',
    },
    {
      workspace: 'packages/a',
      file: 'package.json',
      rule: 'side-effects',
      message: '`sideEffects` must be declared for the universal target',
    },
    {
      workspace: 'packages/b',
      file: 'eslint.config.ts',
      rule: 'eslint',
      message: 'must use only the browser configurations of @simbo/eslint-config (found node)',
    },
  ],
};
