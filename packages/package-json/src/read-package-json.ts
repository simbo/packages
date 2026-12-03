import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { cwd } from 'node:process';

import { stringifyError } from '@simbo/stringify-error';
import type { PackageJson } from 'type-fest';

const NAME = 'package.json';

/**
 * Reads the package.json file from the specified path without normalizing it.
 *
 * @param path - The path to the package.json file or its directory.
 * @returns The parsed package.json object.
 * @throws {Error} An error if the file cannot be read or contains invalid JSON.
 */
export async function readPackageJson(path = cwd()): Promise<PackageJson> {
  try {
    const file = basename(path) === NAME ? path : join(path, NAME);
    return JSON.parse(await readFile(file, 'utf8')) as PackageJson;
  } catch (error) {
    throw new Error(`Failed to read ${NAME}: ${stringifyError(error)}`, { cause: error });
  }
}
