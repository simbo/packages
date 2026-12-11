import { execFile } from 'node:child_process';
import { chmod, lstat, mkdir, mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { getPathType } from './get-path-type.js';

const isWindows = process.platform === 'win32';
const isRoot = process.getuid?.() === 0;

let root: string;
let server: Server | undefined;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'accessible-'));
  await writeFile(join(root, 'file.txt'), 'content');
  await mkdir(join(root, 'directory'));
  await writeFile(join(root, 'directory', 'file.txt'), 'content');
  await symlink('file.txt', join(root, 'file-link'));
  await symlink('directory', join(root, 'directory-link'));
  await symlink('missing.txt', join(root, 'broken-link'));
  await symlink('loop', join(root, 'loop'));
});

afterAll(async () => {
  await new Promise<void>(resolve => {
    if (server) {
      server.close(() => {
        resolve();
      });
    } else {
      resolve();
    }
  });
  await rm(root, { recursive: true, force: true });
});

describe('getPathType', () => {
  it.each([
    ['file.txt', 'file'],
    ['directory', 'directory'],
    ['file-link', 'symlink'],
    ['directory-link', 'symlink'],
    ['broken-link', 'symlink'],
  ])('returns the type of %s', async (name, type) => {
    expect(await getPathType(join(root, name))).toBe(type);
  });

  it('returns undefined for a missing path', async () => {
    expect(await getPathType(join(root, 'missing.txt'))).toBeUndefined();
  });

  it('returns undefined for a path below a file', async () => {
    expect(await getPathType(join(root, 'file.txt', 'child'))).toBeUndefined();
    expect(await getPathType(`${join(root, 'file-link')}/`)).toBeUndefined();
  });

  it('follows links in parent directories and before a trailing slash', async () => {
    expect(await getPathType(join(root, 'directory-link', 'file.txt'))).toBe('file');
    expect(await getPathType(`${join(root, 'directory-link')}/`)).toBe('directory');
  });

  it.skipIf(isWindows)('returns fifo for a named pipe', async () => {
    const path = join(root, 'fifo');
    await promisify(execFile)('mkfifo', [path]);
    expect(await getPathType(path)).toBe('fifo');
  });

  it.skipIf(isWindows)('returns socket for a Unix domain socket', async () => {
    const path = join(root, 'socket');
    server = createServer();
    await new Promise<void>((resolve, reject) => {
      server?.once('error', reject);
      server?.listen(path, resolve);
    });
    expect(await getPathType(path)).toBe('socket');
  });

  it.skipIf(isWindows)('returns character-device for /dev/null', async () => {
    expect(await getPathType('/dev/null')).toBe('character-device');
  });

  it.skipIf(isWindows)('returns block-device for a block device', async ({ skip }) => {
    const names = await readdir('/dev');
    let device: string | undefined;
    for (const name of names) {
      const stats = await lstat(join('/dev', name)).catch(() => null);
      if (stats?.isBlockDevice()) {
        device = join('/dev', name);
        break;
      }
    }
    // CI runners have block devices; containers often do not.
    if (!device && !process.env.CI) {
      skip('no block device found');
      return;
    }
    expect(device).toBeDefined();
    expect(await getPathType(device as string)).toBe('block-device');
  });

  it('rethrows errors other than a missing path', async () => {
    await expect(getPathType(join(root, 'loop', 'child'))).rejects.toMatchObject({ code: 'ELOOP' });
  });

  it.skipIf(isWindows || isRoot)('rethrows a permission error', async () => {
    const directory = join(root, 'locked');
    await mkdir(directory);
    await writeFile(join(directory, 'file.txt'), 'content');
    await chmod(directory, 0o000);
    try {
      await expect(getPathType(join(directory, 'file.txt'))).rejects.toMatchObject({ code: 'EACCES' });
    } finally {
      await chmod(directory, 0o700);
    }
  });
});
