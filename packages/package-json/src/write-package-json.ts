import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { stringifyError } from '@simbo/stringify-error';
import type { PackageJson } from 'type-fest';
import { writeJsonFile } from 'write-json-file';

import type { WritePackageJsonOptions } from './package-json.types.js';
import { sortPackageJson } from './sort-package-json.js';

const NAME = 'package.json';

const DEFAULT_INDENT = 2;

const DEPENDENCY_KEYS = new Set(['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']);

/**
 * Writes a package.json file with `write-json-file`.
 *
 * The file is written atomically and missing directories are created. An
 * existing file keeps its indentation and its trailing newline or lack of one.
 * Empty dependency objects are removed and dependencies are sorted
 * alphabetically.
 *
 * @param path - The path to the package.json file or its directory.
 * @param packageJson - The package.json object to write.
 * @param options - Options for writing.
 * @throws {Error} An error if the file cannot be written.
 */
export async function writePackageJson(
  path: string,
  packageJson: PackageJson,
  options: WritePackageJsonOptions = {},
): Promise<void> {
  const { indent = DEFAULT_INDENT, sort = false } = options;
  try {
    const file = basename(path) === NAME ? path : join(path, NAME);
    const data = cleanDependencies(sort ? sortPackageJson(packageJson, sort === true ? {} : sort) : packageJson);
    await writeJsonFile(file, data, { indent, detectIndent: !(await isEmptyObject(file)) });
  } catch (error) {
    throw new Error(`Failed to write package.json: ${stringifyError(error)}`, { cause: error });
  }
}

/**
 * Removes empty dependency objects and sorts the dependencies by name.
 *
 * @param packageJson - The package.json object.
 * @returns A copy with cleaned dependency objects.
 */
function cleanDependencies(packageJson: PackageJson): PackageJson {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(packageJson)) {
    if (value === null || typeof value !== 'object' || !DEPENDENCY_KEYS.has(key)) {
      result[key] = value;
    } else if (Object.keys(value).length > 0) {
      result[key] = Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    }
  }
  return result as PackageJson;
}

/**
 * Checks whether an existing file contains only an empty object, whose
 * indentation cannot be detected.
 *
 * @param file - The path to the package.json file.
 * @returns Whether the file exists and contains only `{}`.
 */
async function isEmptyObject(file: string): Promise<boolean> {
  try {
    return (await readFile(file, 'utf8')).trim() === '{}';
  } catch {
    return false;
  }
}
