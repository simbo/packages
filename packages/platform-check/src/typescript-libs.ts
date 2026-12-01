import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import typescript from 'typescript';

import { ES5_YEAR } from './es-mapping.js';
import type { LibFile } from './internal.types.js';
import type { PlatformTargets } from './platform-check.types.js';

/**
 * The ECMAScript libs of TypeScript, such as `es5`, `es2024` or
 * `es2024.promise`, without `esnext` and `full`.
 */
const ES_LIB = /^es(?:5|20\d\d)(?:\.[\d.a-z]+)?$/u;

const LIB_FILE = /^lib\.(?<name>.+)\.d\.ts$/u;

const libDirectory = dirname(typescript.getDefaultLibFilePath({}));

/**
 * The parsed lib files, by lib name.
 */
const libCache = new Map<string, Promise<LibFile>>();

/**
 * Reads a lib file of the installed TypeScript.
 *
 * @param name - The lib name, such as `es2024.promise`.
 * @returns The references and whether the file declares anything.
 */
async function readLib(name: string): Promise<LibFile> {
  let lib = libCache.get(name);
  if (!lib) {
    lib = readFile(join(libDirectory, `lib.${name}.d.ts`), 'utf8').then(text => ({
      references: typescript
        .preProcessFile(text, false, false)
        .libReferenceDirectives.map(reference => reference.fileName.toLowerCase()),
      declares:
        typescript.createSourceFile(`lib.${name}.d.ts`, text, typescript.ScriptTarget.Latest).statements.length > 0,
    }));
    libCache.set(name, lib);
  }
  return lib;
}

/**
 * Expands libs into the ECMAScript sub-libs they contain.
 *
 * @param names - Lib names, such as `es2025` or `es2024.promise`, in any case.
 * @returns The ECMAScript sub-libs, in lowercase and sorted.
 */
export async function expandEsLibs(names: string[]): Promise<string[]> {
  const visited = new Set<string>();
  const result = new Set<string>();
  let pending = names.map(name => name.toLowerCase());
  while (pending.length > 0) {
    const current = pending.filter(name => !visited.has(name));
    for (const name of current) visited.add(name);
    const libs = await Promise.all(current.map(async name => ({ name, lib: await readLib(name) })));
    pending = [];
    for (const { name, lib } of libs) {
      if (lib.declares && (ES_LIB.test(name) || name.startsWith('esnext.'))) result.add(name);
      pending.push(...lib.references);
    }
  }
  return [...result].toSorted((a, b) => a.localeCompare(b));
}

/**
 * Lists the ECMAScript sub-libs that the installed TypeScript knows, without
 * `esnext`.
 *
 * @returns The sub-libs, in lowercase and sorted.
 */
export async function getTypeScriptEsLibs(): Promise<string[]> {
  const names = (await readdir(libDirectory))
    .map(file => LIB_FILE.exec(file)?.groups?.name)
    .filter((name): name is string => name !== undefined && ES_LIB.test(name));
  return expandEsLibs(names);
}

/**
 * Lists the ECMAScript versions that the installed TypeScript accepts as
 * `target`, from ES2015 on.
 *
 * @returns The versions as years, ascending.
 */
export function getTypeScriptTargets(): number[] {
  return Object.keys(typescript.ScriptTarget)
    .map(name => /^ES(?<year>20\d\d)$/u.exec(name)?.groups?.year)
    .filter((year): year is string => year !== undefined)
    .map(Number)
    .toSorted((a, b) => a - b);
}

/**
 * Converts a `target` of TypeScript into a year.
 *
 * @param target - The script target.
 * @returns The year, such as `2024`; `2009` for ES5, `Infinity` for ESNext.
 */
function targetToYear(target: typescript.ScriptTarget): number {
  // The reverse mapping of the enum may return an alias such as `LatestStandard`.
  for (const [name, value] of Object.entries(typescript.ScriptTarget)) {
    if (value !== target) continue;
    if (/^ES[35]$/u.test(name)) return ES5_YEAR;
    const year = /^ES(?<year>\d{4})$/u.exec(name)?.groups?.year;
    if (year !== undefined) return Number(year);
  }
  return Infinity;
}

/**
 * Formats a year of an ECMAScript version for messages.
 *
 * @param year - The year, as returned for `target`.
 * @returns The version, such as `ES2024`, `ES5` or `ESNext`.
 */
export function formatTarget(year: number): string {
  if (year === Infinity) return 'ESNext';
  return year <= ES5_YEAR ? 'ES5' : `ES${year}`;
}

/**
 * Reads the effective `lib`, `target` and `resolveJsonModule` of a TypeScript
 * configuration, following `extends`.
 *
 * @param config - A configuration file path or a package specifier, as in `extends`.
 * @param basePath - The directory to resolve `config` from.
 * @returns The effective settings, with `lib` expanded into ECMAScript sub-libs.
 * @throws {Error} If the configuration cannot be read.
 */
export async function readConfiguredTargets(config: string, basePath: string): Promise<PlatformTargets> {
  // The TypeScript configuration API is synchronous.
  const parsed = typescript.parseJsonConfigFileContent({ extends: config, files: [] }, typescript.sys, basePath);
  if (parsed.errors.length > 0) {
    const messages = parsed.errors.map(error => typescript.flattenDiagnosticMessageText(error.messageText, ' '));
    throw new Error(`Invalid TypeScript configuration ${config}: ${messages.join('; ')}`);
  }
  const { options } = parsed;
  // Without `lib`, TypeScript uses the default lib of the target.
  const libFiles = options.lib ?? [typescript.getDefaultLibFileName(options)];
  const libs = await expandEsLibs(libFiles.map(file => LIB_FILE.exec(file)?.groups?.name ?? file));
  const defaultTarget = /^lib\.es(?<year>\d{4})\.full\.d\.ts$/u.exec(typescript.getDefaultLibFileName(options))?.groups
    ?.year;
  return {
    libs,
    target:
      options.target === undefined
        ? defaultTarget === undefined
          ? ES5_YEAR
          : Number(defaultTarget)
        : targetToYear(options.target),
    resolveJsonModule: options.resolveJsonModule === true,
  };
}
