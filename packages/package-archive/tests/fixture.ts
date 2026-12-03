import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * A temporary directory for a test.
 */
export interface Fixture {
  /**
   * The real path of the directory.
   */
  root: string;

  /**
   * Writes files, creating their directories. Objects are written as JSON.
   */
  write: (files: Record<string, unknown>) => Promise<void>;

  /**
   * Packs a package with the manifest with `pnpm pack` into a directory.
   */
  pack: (manifest: Record<string, unknown>, destination: string) => Promise<string>;

  /**
   * Creates an archive with the manifest as `package/package.json` with `tar`,
   * without `pnpm pack`, so that `workspace:` ranges stay.
   */
  tar: (manifest: unknown, destination: string, file: string) => Promise<void>;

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
  const temporary = await mkdtemp(join(tmpdir(), 'package-archive-'));
  const root = await realpath(temporary);
  let count = 0;

  const write = async (files: Record<string, unknown>): Promise<void> => {
    for (const [path, content] of Object.entries(files)) {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, typeof content === 'string' ? content : `${JSON.stringify(content, undefined, 2)}\n`);
    }
  };

  const pack = async (manifest: Record<string, unknown>, destination: string): Promise<string> => {
    const source = `sources/${count++}`;
    await write({ [`${source}/package.json`]: manifest, [`${source}/index.js`]: 'export {};\n' });
    const { stdout } = await execFileAsync('pnpm', ['pack', '--json', '--pack-destination', join(root, destination)], {
      cwd: join(root, source),
    });
    const { filename } = JSON.parse(stdout) as { filename: string };
    return basename(filename);
  };

  const tar = async (manifest: unknown, destination: string, file: string): Promise<void> => {
    const source = `sources/${count++}`;
    await write({ [`${source}/package/package.json`]: manifest });
    await mkdir(join(root, destination), { recursive: true });
    await execFileAsync('tar', ['-czf', join(root, destination, file), '-C', join(root, source), 'package']);
  };

  const cleanup = async (): Promise<void> => {
    await rm(root, { recursive: true, force: true });
  };

  return { root, write, pack, tar, cleanup };
}

/**
 * Returns the reason a promise rejects with.
 *
 * @param promise - The promise.
 * @returns The rejection reason.
 * @throws {Error} If the promise resolves.
 */
export async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the promise to reject.');
}
