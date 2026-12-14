import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { lstat, mkdir, mkdtemp, open, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { getStatsType } from './get-stats-type.js';

const isWindows = process.platform === 'win32';

let root: string;
let server: Server | undefined;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'accessible-stats-'));
  await writeFile(join(root, 'file.txt'), 'content');
  await mkdir(join(root, 'directory'));
  await symlink('file.txt', join(root, 'file-link'));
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

describe('getStatsType', () => {
  it.each([
    ['file.txt', 'file'],
    ['directory', 'directory'],
    ['file-link', 'symlink'],
  ])('returns the type of %s from lstat', async (name, type) => {
    const stats = await lstat(join(root, name));
    expect(getStatsType(stats)).toBe(type);
  });

  it('returns the type of the target from stat', async () => {
    const stats = await stat(join(root, 'file-link'));
    expect(getStatsType(stats)).toBe('file');
  });

  it('accepts stats with bigint values', async () => {
    const fileStats = await lstat(join(root, 'file.txt'), { bigint: true });
    const linkStats = await lstat(join(root, 'file-link'), { bigint: true });
    expect(getStatsType(fileStats)).toBe('file');
    expect(getStatsType(linkStats)).toBe('symlink');
  });

  it('returns the type of an opened file handle', async () => {
    const handle = await open(join(root, 'file.txt'), constants.O_RDONLY);
    try {
      expect(getStatsType(await handle.stat())).toBe('file');
    } finally {
      await handle.close();
    }
  });

  it('returns the type of an opened directory handle', async () => {
    const handle = await open(join(root, 'directory'), constants.O_RDONLY);
    try {
      expect(getStatsType(await handle.stat())).toBe('directory');
    } finally {
      await handle.close();
    }
  });

  it.skipIf(isWindows)('returns fifo for a named pipe and its opened handle', async () => {
    const path = join(root, 'fifo');
    await promisify(execFile)('mkfifo', [path]);
    expect(getStatsType(await lstat(path))).toBe('fifo');
    const handle = await open(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
    try {
      expect(getStatsType(await handle.stat())).toBe('fifo');
    } finally {
      await handle.close();
    }
  });

  it.skipIf(isWindows)('returns socket for a Unix domain socket', async () => {
    const path = join(root, 'socket');
    server = createServer();
    await new Promise<void>((resolve, reject) => {
      server?.once('error', reject);
      server?.listen(path, resolve);
    });
    expect(getStatsType(await lstat(path))).toBe('socket');
  });

  it.skipIf(isWindows)('returns character-device for an opened /dev/null', async () => {
    const handle = await open('/dev/null', constants.O_RDONLY);
    try {
      expect(getStatsType(await handle.stat())).toBe('character-device');
    } finally {
      await handle.close();
    }
  });
});
