import { readFile } from 'node:fs/promises';
import { basename, join, relative, resolve } from 'node:path';
import { cwd } from 'node:process';

import { readPackageJson } from '@simbo/package-json';
import { stringifyError } from '@simbo/stringify-error';
import type { PackageJson } from 'type-fest';

import { displayPath } from './display-path.js';
import { getDisplayTitle } from './get-display-title.js';
import type { GetWorkspaceMetadataOptions, ValidatedPackageJson, WorkspaceMetadata } from './monorepo-utils.types.js';

/**
 * Get metadata for a workspace.
 *
 * @param workspacePath - The path to the workspace to get metadata for. Should be
 * the path to the directory containing the package.json file. Can be a relative
 * or absolute path.
 * @param options - Options for getting workspace metadata.
 * @returns The metadata for the workspace.
 */
export async function getWorkspaceMetadata(
  workspacePath: string,
  options: GetWorkspaceMetadataOptions = {},
): Promise<WorkspaceMetadata> {
  const { workingDir = cwd() } = options;

  const absolutePath = resolve(workingDir, workspacePath);
  const relativePath = relative(workingDir, absolutePath);
  const folderName = basename(absolutePath);

  const shownPath = displayPath(relativePath);

  const { packageJson, name, version, description } = await aggregatePackageJsonData(absolutePath, shownPath);

  const { readme, title } = await aggregateReadmeData(absolutePath, shownPath);

  return {
    name,
    version,
    description,
    private: !!packageJson.private,
    relativePath,
    absolutePath,
    folderName,
    packageJson,
    readme,
    title,
  };
}

/**
 * Aggregates data from the package.json file.
 *
 * @param absolutePath - The absolute path to the workspace.
 * @param shownPath - The relative path to the workspace for messages.
 * @returns The aggregated package.json data.
 */
async function aggregatePackageJsonData(
  absolutePath: string,
  shownPath: string,
): Promise<{ packageJson: ValidatedPackageJson; name: string; version: string; description: string }> {
  const unvalidated = await readPackageJson(absolutePath);

  const fields: (keyof PackageJson)[] = ['name', 'version', 'description'];

  for (const field of fields) {
    if (typeof unvalidated[field] !== 'string' || unvalidated[field].trim() === '') {
      throw new Error(`Invalid package.json at ${shownPath}: ${field} is required`);
    }
  }

  const packageJson = unvalidated as ValidatedPackageJson;
  const { name, version, description } = packageJson;

  return { packageJson, name, version, description };
}

/**
 * Aggregates data from the README.md file.
 *
 * @param absolutePath - The absolute path to the workspace.
 * @param shownPath - The relative path to the workspace for messages.
 * @returns The aggregated README data.
 */
async function aggregateReadmeData(
  absolutePath: string,
  shownPath: string,
): Promise<{ readme: string; title: string }> {
  let readme: string | undefined;
  let title: string | undefined;

  try {
    readme = await readFile(join(absolutePath, 'README.md'), 'utf8');
    const heading = /^#\s+(.+)$/m.exec(readme)?.[1];
    title = heading === undefined ? undefined : getDisplayTitle(heading);
  } catch (error) {
    throw new Error(`Failed to read README.md at ${shownPath}: ${stringifyError(error)}`, { cause: error });
  }

  if (typeof title !== 'string' || title.length === 0) {
    throw new Error(`Failed to extract the title from README.md at ${shownPath}.`);
  }

  return { readme, title };
}
