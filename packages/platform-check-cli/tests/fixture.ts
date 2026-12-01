import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { PlatformCheckResult } from '@simbo/platform-check';

/**
 * A temporary directory for a test.
 */
export interface Fixture {
  /**
   * The absolute path of the directory.
   */
  root: string;

  /**
   * Writes a file, creating its directories.
   */
  write: (path: string, content: string) => Promise<void>;

  /**
   * Removes the directory.
   */
  cleanup: () => Promise<void>;
}

/**
 * Creates a temporary directory.
 *
 * @returns The fixture.
 */
export async function createFixture(): Promise<Fixture> {
  const directory = await mkdtemp(join(tmpdir(), 'platform-check-cli-'));
  const root = await realpath(directory);
  return {
    root,
    write: async (path, content) => {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, content);
    },
    cleanup: async () => rm(root, { recursive: true, force: true }),
  };
}

/**
 * A platform check result without findings.
 */
export const RESULT: PlatformCheckResult = {
  date: '2026-12-01',
  node: { maintained: [22, 24, 26], activeLts: 26, dropped: [22], lowestVersion: '24.15.0' },
  expected: {
    node: { libs: ['es5', 'es2025.promise'], target: 2025, resolveJsonModule: true },
    browser: { libs: ['es5'], target: 2024, resolveJsonModule: false },
  },
  data: [
    { name: 'web-features', installed: '3.48.0', latest: '3.48.0', published: '2026-11-26T13:04:10.791Z' },
    { name: 'caniuse-lite', installed: '1.0.30001826', latest: '1.0.30001829', published: '2026-11-11T07:09:06Z' },
  ],
  findings: [],
};
