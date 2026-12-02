import { readFile, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import typescript from 'typescript';

import { TargetConfigFileError } from './target-config-file-error.js';

/**
 * Reads a file if it exists.
 *
 * @param path - The file path.
 * @returns The file content, or `undefined` if the file does not exist.
 * @throws {Error} If the file exists but cannot be read.
 */
export async function readOptional(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

/**
 * Reads the first file of a list that exists in a directory.
 *
 * @param directory - The directory.
 * @param files - The file names, in the order to look for them.
 * @returns The name and content of the first file found, or `undefined` if none exists.
 */
export async function readFirst(
  directory: string,
  files: readonly string[],
): Promise<{ file: string; text: string } | undefined> {
  for (const file of files) {
    const text = await readOptional(join(directory, file));
    if (text !== undefined) return { file, text };
  }
  return undefined;
}

/**
 * Reads and parses the `package.json` of a package.
 *
 * @param directory - The package directory.
 * @returns The parsed manifest.
 * @throws {TargetConfigFileError} If the manifest is missing or not a JSON object.
 */
export async function readManifest(directory: string): Promise<Record<string, unknown>> {
  const path = join(directory, 'package.json');
  const text = await readOptional(path);
  if (text === undefined) throw new TargetConfigFileError(`The package has no package.json: ${path}`, { path });
  let manifest: unknown;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    throw new TargetConfigFileError(`Failed to parse ${path}`, { path, cause: error });
  }
  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
    throw new TargetConfigFileError(`The manifest is not a JSON object: ${path}`, { path });
  }
  return manifest as Record<string, unknown>;
}

/**
 * Parses a JavaScript or TypeScript module.
 *
 * @param path - The absolute path of the module.
 * @param text - The content of the module.
 * @returns The syntax tree.
 * @throws {TargetConfigFileError} If the module has syntax errors.
 */
export function parseModule(path: string, text: string): typescript.SourceFile {
  const { diagnostics = [] } = typescript.transpileModule(text, { fileName: path, reportDiagnostics: true });
  const diagnostic = diagnostics.at(0);
  if (diagnostic) {
    throw new TargetConfigFileError(
      `Failed to parse ${path}: ${typescript.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`,
      { path },
    );
  }
  return typescript.createSourceFile(path, text, typescript.ScriptTarget.Latest, true);
}

/**
 * Resolves a module specifier as Node.js does from a package directory,
 * following the `exports` of the package that provides it.
 *
 * @param directory - The package directory to resolve from.
 * @param specifier - The module specifier, such as `@simbo/tsconfig/node`.
 * @returns The real path of the resolved file, or `undefined` if it cannot be resolved.
 */
export async function resolveFrom(directory: string, specifier: string): Promise<string | undefined> {
  try {
    return await realpath(createRequire(join(directory, 'package.json')).resolve(specifier));
  } catch {
    return undefined;
  }
}
