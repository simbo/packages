import { realpath } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import typescript from 'typescript';

import { readOptional, resolveFrom } from './files.js';
import { TARGETS } from './get-target.js';
import type { Problem } from './internal.types.js';
import type { Target } from './target-config-check.types.js';
import { TargetConfigFileError } from './target-config-file-error.js';

/**
 * The TypeScript configurations of a package that are checked.
 */
export const TSCONFIG_FILES = ['tsconfig.json', 'tsconfig.build.json'];

/**
 * The prefix of the `@simbo/tsconfig` presets.
 */
const PRESET_PREFIX = '@simbo/tsconfig/';

/**
 * The codes of TypeScript diagnostics about `extends` that make a configuration unusable.
 */
const EXTENDS_DIAGNOSTIC_CODES = {
  cannotReadFile: 5083,
  fileNotFound: 6053,
  circularity: 18_000,
  invalidPath: 18_001,
};
const EXTENDS_DIAGNOSTICS = new Set(Object.values(EXTENDS_DIAGNOSTIC_CODES));

/**
 * A host that reads files like TypeScript but lists no directory contents, so
 * that parsing a configuration resolves its `extends` chain without
 * collecting the source files of `include`.
 */
const PARSE_HOST: typescript.ParseConfigHost = { ...typescript.sys, readDirectory: () => [] };

/**
 * Checks that the TypeScript configurations of a package extend the preset of
 * its target, directly or through other configurations, and no preset of
 * another target. For the `browser` target, presets based on
 * `@simbo/tsconfig/browser`, such as `vite` and `vue`, are accepted.
 *
 * @param directory - The package directory.
 * @param target - The target of the package.
 * @returns The problems found.
 * @throws {TargetConfigFileError} If a configuration cannot be parsed or its `extends` cannot be resolved.
 */
export async function checkTsconfigs(directory: string, target: Target): Promise<Problem[]> {
  const problems: Problem[] = [];
  const presets = await resolvePresets(directory);
  for (const file of TSCONFIG_FILES) {
    const path = join(directory, file);
    const text = await readOptional(path);
    if (text === undefined) continue;
    const chain = await getExtendedFiles(path, text);
    const extended = new Set([...chain].map(extendedFile => presets.get(extendedFile)));
    const found = TARGETS.filter(preset => extended.has(preset));
    if (found.length === 1 && found[0] === target) continue;
    const expected = `${PRESET_PREFIX}${target}${target === 'browser' ? ' or a preset based on it' : ''}`;
    const suffix = found.length === 0 ? '' : ` (found ${found.map(preset => `${PRESET_PREFIX}${preset}`).join(', ')})`;
    problems.push({ file, rule: 'tsconfig', message: `must extend ${expected}${suffix}` });
  }
  return problems;
}

/**
 * Resolves the files of the target presets of `@simbo/tsconfig` that are
 * installed for a package.
 *
 * @param directory - The package directory.
 * @returns The targets by the real path of their preset file; presets that cannot be resolved are missing.
 */
async function resolvePresets(directory: string): Promise<Map<string, Target>> {
  const files = await Promise.all(
    TARGETS.map(async target => [await resolveFrom(directory, `${PRESET_PREFIX}${target}`), target] as const),
  );
  return new Map(files.filter((entry): entry is [string, Target] => entry[0] !== undefined));
}

/**
 * Collects the files that a TypeScript configuration extends, transitively,
 * as TypeScript resolves them.
 *
 * @param path - The absolute path of the configuration.
 * @param text - The content of the configuration.
 * @returns The real paths of the extended files.
 * @throws {TargetConfigFileError} If the configuration cannot be parsed or its `extends` cannot be resolved.
 */
async function getExtendedFiles(path: string, text: string): Promise<Set<string>> {
  const { error } = typescript.parseConfigFileTextToJson(path, text);
  const sourceFile = typescript.readJsonConfigFile(path, () => text);
  const diagnostic =
    error ??
    typescript
      .parseJsonSourceFileConfigFileContent(sourceFile, PARSE_HOST, dirname(path), undefined, path)
      .errors.find(({ code }) => EXTENDS_DIAGNOSTICS.has(code));
  if (diagnostic) {
    throw new TargetConfigFileError(
      `Invalid TypeScript configuration ${path}: ${typescript.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`,
      { path },
    );
  }
  return new Set(await Promise.all((sourceFile.extendedSourceFiles ?? []).map(async file => realpath(file))));
}
