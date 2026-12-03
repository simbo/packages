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
  typescript: { version: '6.0.3', path: '/repository/node_modules/typescript', esLibs: ['es5', 'es2025.promise'] },
  expected: {
    node: { libs: ['es5', 'es2025.promise'], target: 2025, resolveJsonModule: true },
    browser: { libs: ['es5'], target: 2024, resolveJsonModule: false },
  },
  skippedPresets: [],
  data: [
    {
      name: 'web-features',
      dependent: '@simbo/platform-check',
      range: '^3.48.0',
      installed: '3.48.0',
      published: '2026-11-26T13:04:10.791Z',
      latestInRange: '3.48.0',
      latest: '4.0.0',
      latestPublished: '2026-11-30T00:00:00Z',
    },
    {
      name: 'caniuse-lite',
      dependent: 'browserslist',
      range: '^1.0.30001800',
      installed: '1.0.30001826',
      published: '2026-11-11T07:09:06Z',
      latestInRange: '1.0.30001829',
      latest: '1.0.30001829',
      latestPublished: '2026-11-28T00:00:00Z',
    },
  ],
  findings: [],
};
