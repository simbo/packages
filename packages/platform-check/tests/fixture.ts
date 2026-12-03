import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { FetchFn, NodeSchedule } from '../src/platform-check.types.js';

/**
 * A temporary directory for a test.
 */
export interface Fixture {
  /**
   * The absolute path of the directory.
   */
  root: string;

  /**
   * Writes a file, creating its directories; objects are written as JSON.
   */
  write: (path: string, content: string | object) => Promise<void>;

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
  const directory = await mkdtemp(join(tmpdir(), 'platform-check-'));
  const root = await realpath(directory);
  return {
    root,
    write: async (path, content) => {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, undefined, 2));
    },
    cleanup: async () => rm(root, { recursive: true, force: true }),
  };
}

/**
 * A Node.js release schedule for tests.
 */
export const SCHEDULE: NodeSchedule = {
  'v0.12': { start: '2015-02-06', end: '2016-12-31' },
  v20: { start: '2023-04-18', lts: '2023-10-24', maintenance: '2024-10-22', end: '2026-04-30', codename: 'Iron' },
  v22: { start: '2024-04-24', lts: '2024-10-29', maintenance: '2025-10-21', end: '2027-04-30', codename: 'Jod' },
  v23: { start: '2024-10-16', maintenance: '2025-04-01', end: '2025-06-01' },
  v24: { start: '2025-05-06', lts: '2025-10-28', maintenance: '2026-10-20', end: '2028-04-30', codename: 'Krypton' },
  v26: { start: '2026-04-22', lts: '2026-10-28', maintenance: '2027-10-20', end: '2029-04-30' },
  v28: { start: '2027-04-21', lts: '2027-10-26', maintenance: '2028-10-17', end: '2030-04-30' },
};

/**
 * Creates a fetch function that serves the release schedule and npm registry
 * data from memory.
 *
 * @param registry - Registry documents by package name.
 * @returns The fetch function.
 */
export function createFetch(registry: Partial<Record<string, object>> = {}): FetchFn {
  return async (url: string) => {
    if (url.endsWith('/schedule.json')) return Response.json(SCHEDULE);
    const name = decodeURIComponent(url.replace('https://registry.npmjs.org/', ''));
    const document = registry[name];
    return document === undefined ? new Response('Not found', { status: 404 }) : Response.json(document);
  };
}

/**
 * The packages that the check loads from the repository.
 */
export const LOADED_PACKAGES = ['typescript', 'web-features', '@mdn/browser-compat-data'];

/**
 * Links installed packages of this library into the `node_modules` folder of
 * a fixture, as if the fixture depended on them.
 *
 * @param fixture - The fixture.
 * @param names - The package names.
 * @param directory - The directory relative to the fixture root.
 */
export async function linkPackages(
  fixture: Fixture,
  names: string[] = LOADED_PACKAGES,
  directory = '.',
): Promise<void> {
  for (const name of names) {
    const link = join(fixture.root, directory, 'node_modules', name);
    await mkdir(dirname(link), { recursive: true });
    await symlink(join(import.meta.dirname, '..', 'node_modules', name), link, 'dir');
  }
}
