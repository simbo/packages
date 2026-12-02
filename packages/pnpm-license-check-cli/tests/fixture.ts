import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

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
  const directory = await mkdtemp(join(tmpdir(), 'pnpm-license-check-cli-'));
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
