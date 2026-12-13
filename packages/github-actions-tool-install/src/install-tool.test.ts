import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

import { ChecksumMismatchError as Sha256SumsChecksumMismatchError } from '@simbo/sha256sums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChecksumMismatchError } from './checksum-mismatch-error.js';
import type { InstallToolOptions } from './github-actions-tool-install.types.js';
import { installTool } from './install-tool.js';

const run = promisify(execFile);

const script = '#!/bin/sh\necho "tool 1.2.3"\n';

let root: string;
let toolCache: string;
let runnerTemp: string;
let releases: string;
let server: Server;
let baseUrl: string;
let requests: string[];
const environment = { ...process.env };

/**
 * Computes the SHA-256 checksum of a buffer or string.
 *
 * @param content - The content.
 * @returns The checksum in lowercase.
 */
function sha256(content: Buffer | string): string {
  return createHash('sha256').update(content).digest('hex');
}

/**
 * Builds a release archive from files, using the system `tar` or `zip`.
 *
 * @param fileName - The file name of the archive in the release directory.
 * @param files - The file contents by relative path.
 * @returns The checksum of the archive.
 */
async function buildArchive(fileName: string, files: Record<string, string>): Promise<string> {
  const source = await mkdtemp(join(root, 'source-'));
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(source, path)), { recursive: true });
    await writeFile(join(source, path), content, { mode: 0o644 });
  }
  const archive = join(releases, fileName);
  await (fileName.endsWith('.zip')
    ? run('zip', ['-q', '-r', archive, '.'], { cwd: source })
    : run('tar', ['-czf', archive, '-C', source, '.']));
  return sha256(await readFile(archive));
}

/**
 * Installs a tool from the local release server.
 *
 * @param fileName - The file name of the release.
 * @param options - The remaining options.
 * @returns The path of the binary.
 */
async function install(fileName: string, options: Omit<InstallToolOptions, 'url'>): Promise<string> {
  return installTool({ url: `${baseUrl}/${fileName}`, ...options });
}

/**
 * Reads a release file for a request of the local release server. Only files
 * that exist in the releases directory are served, by their listed name, so a
 * request path cannot reach other files.
 *
 * @param url - The request URL, such as `/tool.tar.gz`.
 * @returns The content of the release file.
 * @throws {Error} if there is no release file with that name.
 */
async function readRelease(url: string): Promise<Buffer> {
  const requested = decodeURIComponent(new URL(url, 'http://localhost').pathname.slice(1));
  const file = (await readdir(releases)).find(name => name === requested);
  if (file === undefined) {
    throw new Error(`No release file ${requested}.`);
  }
  return readFile(join(releases, file));
}

/**
 * Checks whether a file is executable for its owner.
 *
 * @param path - The file path.
 * @returns Whether the owner execute bit is set.
 */
async function isExecutable(path: string): Promise<boolean> {
  return ((await stat(path)).mode & 0o100) !== 0;
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'github-actions-tool-install-'));
  toolCache = join(root, 'tool-cache');
  runnerTemp = join(root, 'temp');
  releases = join(root, 'releases');
  await Promise.all([mkdir(toolCache), mkdir(runnerTemp), mkdir(releases)]);
  process.env.RUNNER_TOOL_CACHE = toolCache;
  process.env.RUNNER_TEMP = runnerTemp;
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);

  requests = [];
  server = createServer((request, response) => {
    requests.push(request.url ?? '');
    readRelease(request.url ?? '')
      .then(content => {
        response.writeHead(200, { 'content-type': 'application/octet-stream' });
        response.end(content);
      })
      .catch(() => {
        response.writeHead(404);
        response.end();
      });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  vi.restoreAllMocks();
  process.env = { ...environment };
  await new Promise<void>(resolve =>
    server.close(() => {
      resolve();
    }),
  );
  await rm(root, { recursive: true, force: true });
});

describe('installTool', () => {
  it('installs a binary from a tar.gz archive', async () => {
    const checksum = await buildArchive('tool.tar.gz', { tool: script, 'LICENSE.md': 'MIT' });

    const binary = await install('tool.tar.gz', {
      name: 'tool',
      version: '1.2.3',
      sha256: checksum,
      archive: 'tar.gz',
    });

    expect(binary).toBe(join(toolCache, 'tool', '1.2.3', process.arch, 'tool'));
    expect(await readFile(binary, 'utf8')).toBe(script);
    const license = join(dirname(binary), 'LICENSE.md');
    expect(await readFile(license, 'utf8')).toBe('MIT');
    expect(await isExecutable(binary)).toBe(true);
    const { stdout } = await run(binary);
    expect(stdout).toBe('tool 1.2.3\n');
  });

  it('installs a binary from a nested path of a zip archive', async () => {
    const checksum = await buildArchive('tool.zip', { 'tool-1.2.3/bin/tool': script });

    const binary = await install('tool.zip', {
      name: 'tool',
      version: '1.2.3',
      sha256: checksum,
      archive: 'zip',
      binary: 'tool-1.2.3/bin/tool',
      arch: 'arm64',
    });

    expect(binary).toBe(join(toolCache, 'tool', '1.2.3', 'arm64', 'tool-1.2.3', 'bin', 'tool'));
    expect(await readFile(binary, 'utf8')).toBe(script);
    expect(await isExecutable(binary)).toBe(true);
  });

  it('installs a raw binary under the binary name and makes it executable', async () => {
    await writeFile(join(releases, 'tool_linux_amd64'), script, { mode: 0o644 });

    const binary = await install('tool_linux_amd64', {
      name: 'tool',
      version: '1.2.3',
      sha256: sha256(script).toUpperCase(),
      archive: 'none',
      arch: 'x64',
    });

    expect(binary).toBe(join(toolCache, 'tool', '1.2.3', 'x64', 'tool'));
    expect(await readFile(binary, 'utf8')).toBe(script);
    expect(await isExecutable(binary)).toBe(true);
  });

  it('downloads and verifies again although the tool cache holds the version', async () => {
    await writeFile(join(releases, 'tool'), script);
    const options = { name: 'tool', version: '1.2.3', sha256: sha256(script), archive: 'none' } as const;
    const binary = await install('tool', options);
    await writeFile(binary, 'tampered');

    await expect(install('tool', options)).resolves.toBe(binary);

    expect(requests).toEqual(['/tool', '/tool']);
    expect(await readFile(binary, 'utf8')).toBe(script);
  });

  it('removes the download and the extracted files from the temporary directory', async () => {
    const checksum = await buildArchive('tool.tar.gz', { tool: script });

    await install('tool.tar.gz', { name: 'tool', version: '1.2.3', sha256: checksum, archive: 'tar.gz' });

    expect(await readdir(runnerTemp)).toEqual([]);
  });

  it('rejects a checksum mismatch and caches nothing', async () => {
    const checksum = await buildArchive('tool.tar.gz', { tool: script });
    const expected = 'a'.repeat(64);

    const rejection = await install('tool.tar.gz', {
      name: 'tool',
      version: '1.2.3',
      sha256: expected.toUpperCase(),
      archive: 'tar.gz',
    }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ChecksumMismatchError);
    expect(rejection).toBeInstanceOf(Sha256SumsChecksumMismatchError);
    expect(rejection).toMatchObject({
      name: 'ChecksumMismatchError',
      url: `${baseUrl}/tool.tar.gz`,
      file: `${baseUrl}/tool.tar.gz`,
      expected,
      actual: checksum,
      message: `Checksum mismatch for ${baseUrl}/tool.tar.gz: expected ${expected}, got ${checksum}.`,
    });
    expect(await readdir(toolCache)).toEqual([]);
    expect(await readdir(runnerTemp)).toEqual([]);
  });

  it('rejects an archive without the binary and caches nothing', async () => {
    const checksum = await buildArchive('tool.tar.gz', { other: script });

    await expect(
      install('tool.tar.gz', { name: 'tool', version: '1.2.3', sha256: checksum, archive: 'tar.gz' }),
    ).rejects.toThrow(`The archive of ${baseUrl}/tool.tar.gz does not contain the binary tool.`);
    expect(await readdir(toolCache)).toEqual([]);
  });

  it('rejects a failed download', async () => {
    await expect(
      install('missing.tar.gz', { name: 'tool', version: '1.2.3', sha256: 'a'.repeat(64), archive: 'tar.gz' }),
    ).rejects.toThrow('Unexpected HTTP response: 404');
  });

  it.each([
    ['an invalid checksum', { sha256: 'abc' }, 'Invalid SHA-256 checksum'],
    ['a checksum with non-hexadecimal characters', { sha256: 'g'.repeat(64) }, 'Invalid SHA-256 checksum'],
    ['an unsupported archive format', { archive: 'tar.xz' }, 'Unsupported archive format'],
    ['a binary path without an archive', { archive: 'none', binary: 'bin/tool' }, 'must be a file name'],
    ['a binary path that leaves the archive', { binary: '../tool' }, 'must be a relative path inside'],
    [
      'a nested binary path that leaves the archive',
      { binary: String.raw`bin\..\..\tool` },
      'must be a relative path inside',
    ],
    ['an absolute binary path', { binary: '/usr/bin/tool' }, 'must be a relative path inside'],
    ['an empty binary', { binary: '' }, 'must be a relative path inside'],
  ])('rejects %s before downloading', async (_, override, message) => {
    const options = { name: 'tool', version: '1.2.3', sha256: 'a'.repeat(64), archive: 'tar.gz', ...override };

    const rejection = await install('tool.tar.gz', options as Omit<InstallToolOptions, 'url'>).catch(
      (error: unknown) => error,
    );

    expect(rejection).toBeInstanceOf(TypeError);
    expect((rejection as TypeError).message).toContain(message);
    expect(requests).toEqual([]);
  });
});
