import { appendFile, copyFile, mkdir, mkdtemp, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { execFile } from '@simbo/exec-file';
import { writeChecksums } from '@simbo/package-archive';
import { getPackageArchiveName } from '@simbo/package-json';

/**
 * A release with its archive and `SHA256SUMS`, as the GitHub CLI downloads it.
 */
export interface ReleaseFixture {
  /**
   * The temporary directory of the fixture.
   */
  root: string;

  /**
   * Creates a new download directory.
   */
  createDirectory: () => Promise<string>;

  /**
   * Packs a package and writes `SHA256SUMS` into a new release directory,
   * optionally renaming the archive.
   */
  release: (
    manifest: { name: string; version: string; private?: boolean; publishConfig?: Record<string, string> },
    archive?: string,
  ) => Promise<string>;

  /**
   * Appends a byte to an archive, so that its checksum fails.
   */
  tamper: (releaseDir: string, archive: string) => Promise<void>;

  /**
   * Copies the files of a release directory into a download directory, as
   * `gh release download` does.
   */
  download: (releaseDir: string, files: readonly string[], directory: string) => Promise<void>;

  /**
   * Removes the directory.
   */
  cleanup: () => Promise<void>;
}

/**
 * Creates a temporary directory for releases.
 *
 * @returns The fixture.
 */
export async function createReleaseFixture(): Promise<ReleaseFixture> {
  const temporary = await mkdtemp(join(tmpdir(), 'package-archive-cli-'));
  const root = await realpath(temporary);
  let count = 0;

  const createDirectory = async (): Promise<string> => {
    const directory = join(root, `download-${count++}`);
    await mkdir(directory);
    return directory;
  };

  const release = async (
    manifest: { name: string; version: string; private?: boolean; publishConfig?: Record<string, string> },
    archive = getPackageArchiveName(manifest),
  ): Promise<string> => {
    const source = join(root, `source-${count}`);
    const releaseDir = join(root, `release-${count++}`);
    await mkdir(source);
    await writeFile(join(source, 'package.json'), JSON.stringify(manifest));
    await execFile('pnpm', ['pack', '--pack-destination', releaseDir], { cwd: source });
    await rename(join(releaseDir, getPackageArchiveName(manifest)), join(releaseDir, archive));
    await writeChecksums(releaseDir, archive);
    return releaseDir;
  };

  const tamper = async (releaseDir: string, archive: string): Promise<void> => {
    await appendFile(join(releaseDir, archive), 'x');
  };

  const download = async (releaseDir: string, files: readonly string[], directory: string): Promise<void> => {
    for (const file of files) await copyFile(join(releaseDir, file), join(directory, file));
  };

  const cleanup = async (): Promise<void> => {
    await rm(root, { recursive: true, force: true });
  };

  return { root, createDirectory, release, tamper, download, cleanup };
}
