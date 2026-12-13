import { chmod, rm, stat } from 'node:fs/promises';
import { basename, isAbsolute, join } from 'node:path';
import process from 'node:process';

import { cacheDir, cacheFile, downloadTool, extractTar, extractZip } from '@actions/tool-cache';
import { sha256File } from '@simbo/sha256sums';

import { ChecksumMismatchError } from './checksum-mismatch-error.js';
import type { InstallToolOptions, ToolArchive } from './github-actions-tool-install.types.js';

/**
 * The pattern of a SHA-256 checksum: 64 hexadecimal characters in any case.
 */
export const SHA256_PATTERN = /^[\da-f]{64}$/i;

/**
 * The supported formats of a downloaded release.
 */
export const TOOL_ARCHIVES: readonly ToolArchive[] = ['tar.gz', 'zip', 'none'];

/**
 * The file mode of an installed binary: executable for everyone, writable for
 * the owner.
 */
const BINARY_MODE = 0o755;

/**
 * Downloads a pinned release of a command line tool, verifies its SHA-256
 * checksum, extracts it and adds it to the tool cache of GitHub Actions.
 *
 * The release is downloaded and verified on every call, even if the tool cache
 * already holds the version: on self-hosted runners the tool cache outlives a
 * job, so its content is never trusted blindly.
 *
 * Archives are extracted with `extractTar()` or `extractZip()` of
 * `@actions/tool-cache`. A release without an archive is cached under the
 * binary name. The binary is made executable in both cases.
 *
 * @param options - The tool, its release and the expected checksum.
 * @returns The absolute path of the binary in the tool cache.
 * @throws {TypeError} if `sha256`, `archive` or `binary` is invalid, such as
 *   a `binary` that is absolute or leaves the archive with `..`.
 * @throws {ChecksumMismatchError} if the checksum of the download does not
 *   match; nothing is extracted or cached then.
 * @throws {Error} if the download fails or the archive does not contain the
 *   binary.
 */
export async function installTool(options: InstallToolOptions): Promise<string> {
  const { name, version, url, archive, binary = name, arch = process.arch } = options;
  assertValidOptions(url, options.sha256, archive, binary);
  const expected = options.sha256.toLowerCase();

  const download = await downloadTool(url);
  let extracted: string | undefined;
  try {
    const actual = await sha256File(download);
    if (actual !== expected) {
      throw new ChecksumMismatchError({ url, expected, actual });
    }

    let toolPath: string;
    if (archive === 'none') {
      toolPath = await cacheFile(download, binary, name, version, arch);
    } else {
      extracted = archive === 'zip' ? await extractZip(download) : await extractTar(download);
      if (!(await isFile(join(extracted, binary)))) {
        throw new Error(`The archive of ${url} does not contain the binary ${binary}.`);
      }
      toolPath = await cacheDir(extracted, name, version, arch);
    }

    const binaryPath = join(toolPath, binary);
    await chmod(binaryPath, BINARY_MODE);
    return binaryPath;
  } finally {
    await rm(download, { force: true });
    if (extracted !== undefined) {
      await rm(extracted, { recursive: true, force: true });
    }
  }
}

/**
 * Checks the options of `installTool()` before anything is downloaded.
 *
 * @param url - The URL of the release file, for messages.
 * @param sha256 - The expected SHA-256 checksum.
 * @param archive - The format of the release file.
 * @param binary - The path of the binary inside the archive.
 * @throws {TypeError} if an option is invalid.
 */
function assertValidOptions(url: string, sha256: string, archive: ToolArchive, binary: string): void {
  if (!SHA256_PATTERN.test(sha256)) {
    throw new TypeError(`Invalid SHA-256 checksum for ${url}: ${sha256}.`);
  }
  if (!TOOL_ARCHIVES.includes(archive)) {
    throw new TypeError(`Unsupported archive format for ${url}: ${archive}.`);
  }
  if (binary === '' || isAbsolute(binary) || binary.split(/[/\\]/).includes('..')) {
    throw new TypeError(`The binary of ${url} must be a relative path inside the archive: ${binary}.`);
  }
  if (archive === 'none' && basename(binary) !== binary) {
    throw new TypeError(`The binary of ${url} must be a file name without an archive: ${binary}.`);
  }
}

/**
 * Checks whether a path is a file.
 *
 * @param path - The path to check.
 * @returns Whether the path exists and is a file.
 */
async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}
