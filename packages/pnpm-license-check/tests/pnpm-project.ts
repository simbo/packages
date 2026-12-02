import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * A temporary pnpm project.
 */
export interface PnpmProject {
  /**
   * The absolute path of the project.
   */
  root: string;

  /**
   * Writes a file, creating its directories; objects are written as JSON.
   */
  write: (path: string, content: string | object) => Promise<void>;

  /**
   * Installs the dependencies offline.
   */
  install: () => Promise<void>;

  /**
   * Removes the project.
   */
  cleanup: () => Promise<void>;
}

/**
 * Creates a temporary directory for a pnpm project. Its dependencies are local
 * directories (`file:`), so the install needs no registry.
 *
 * @returns The project.
 */
export async function createPnpmProject(): Promise<PnpmProject> {
  const directory = await mkdtemp(join(tmpdir(), 'pnpm-license-check-'));
  const root = await realpath(directory);
  const write = async (path: string, content: string | object): Promise<void> => {
    const file = join(root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, typeof content === 'string' ? content : `${JSON.stringify(content, undefined, 2)}\n`);
  };
  return {
    root,
    write,
    install: async () => {
      await execFileAsync('pnpm', ['install', '--offline', '--reporter=silent'], { cwd: root });
    },
    cleanup: async () => rm(root, { recursive: true, force: true }),
  };
}
