import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import type { CompilerOptions, Diagnostic, ScriptTarget } from 'typescript';

import { importDependency, OWN_DEPENDENCIES, resolveDependency } from './dependencies.js';
import { ES5_YEAR } from './es-mapping.js';
import type { DependencyContext, LibFile, TsconfigFile, TypeScript, TypeScriptLibs } from './internal.types.js';
import type { PlatformTargets } from './platform-check.types.js';

/**
 * The ECMAScript libs of TypeScript, such as `es5`, `es2024` or
 * `es2024.promise`, without `esnext` and `full`.
 */
const ES_LIB = /^es(?:5|20\d\d)(?:\.(?!full$)[\d.a-z]+)?$/u;

const LIB_FILE = /^lib\.(?<name>.+)\.d\.ts$/u;

/**
 * The diagnostic code of "File '{0}' not found." for package specifiers.
 */
const FILE_NOT_FOUND = 6053;

/**
 * The diagnostic code of "Cannot read file '{0}'." for paths.
 */
const CANNOT_READ_FILE = 5083;

/**
 * Loads TypeScript, from this library or from the repository root.
 *
 * @param context - Where to load TypeScript from.
 * @returns The functions that read libs and configurations with it.
 * @throws {MissingDependencyError} If TypeScript cannot be found.
 * @throws {UnsupportedDependencyError} If the repository provides an unsupported version.
 */
export async function loadTypeScriptLibs(context: DependencyContext = OWN_DEPENDENCIES): Promise<TypeScriptLibs> {
  const dependency = await resolveDependency('typescript', context);
  const { default: typescript } = await importDependency<{ default: TypeScript }>(dependency);
  return createTypeScriptLibs(typescript, dependency.directory);
}

/**
 * Creates the functions that read libs and configurations with a TypeScript
 * instance. Each instance has its own cache of lib files.
 *
 * @param typescript - The TypeScript compiler API.
 * @param path - The absolute directory of the TypeScript package.
 * @returns The functions.
 */
export function createTypeScriptLibs(typescript: TypeScript, path: string): TypeScriptLibs {
  const libDirectory = dirname(typescript.getDefaultLibFilePath({}));
  const libCache = new Map<string, Promise<LibFile>>();
  const readLib = async (name: string): Promise<LibFile> => {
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
  };
  const expand = async (names: string[]): Promise<string[]> => expandEsLibs(names, readLib);
  return {
    version: typescript.version,
    path,
    expandEsLibs: expand,
    getEsLibs: async () => getEsLibs(libDirectory, expand),
    getTargets: () => getTargets(typescript),
    readConfiguredTargets: async (config, basePath) => readConfiguredTargets(typescript, expand, config, basePath),
    readTsconfig: async file => readTsconfig(typescript, expand, file),
  };
}

/**
 * Expands libs into the ECMAScript sub-libs they contain.
 *
 * @param names - Lib names, such as `es2025` or `es2024.promise`, in any case.
 * @param readLib - Reads a lib file.
 * @returns The ECMAScript sub-libs, in lowercase and sorted.
 */
async function expandEsLibs(names: string[], readLib: (name: string) => Promise<LibFile>): Promise<string[]> {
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
 * Lists the ECMAScript sub-libs that TypeScript knows, without `esnext`.
 *
 * @param libDirectory - The directory of the lib files.
 * @param expand - Expands libs into sub-libs.
 * @returns The sub-libs, in lowercase and sorted.
 */
async function getEsLibs(libDirectory: string, expand: (names: string[]) => Promise<string[]>): Promise<string[]> {
  const names = (await readdir(libDirectory))
    .map(file => LIB_FILE.exec(file)?.groups?.name)
    .filter((name): name is string => name !== undefined && ES_LIB.test(name));
  return expand(names);
}

/**
 * Lists the ECMAScript versions that TypeScript accepts as `target`, from
 * ES2015 on.
 *
 * @param typescript - The TypeScript compiler API.
 * @returns The versions as years, ascending.
 */
function getTargets(typescript: TypeScript): number[] {
  return Object.keys(typescript.ScriptTarget)
    .map(name => /^ES(?<year>20\d\d)$/u.exec(name)?.groups?.year)
    .filter((year): year is string => year !== undefined)
    .map(Number)
    .toSorted((a, b) => a - b);
}

/**
 * Converts a `target` of TypeScript into a year.
 *
 * @param typescript - The TypeScript compiler API.
 * @param target - The script target.
 * @returns The year, such as `2024`; `2009` for ES5, `Infinity` for ESNext.
 */
function targetToYear(typescript: TypeScript, target: ScriptTarget): number {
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
 * Derives the settings from parsed compiler options.
 *
 * @param typescript - The TypeScript compiler API.
 * @param expand - Expands libs into sub-libs.
 * @param options - The compiler options.
 * @returns The settings, with `lib` expanded into ECMAScript sub-libs.
 */
async function toTargets(
  typescript: TypeScript,
  expand: (names: string[]) => Promise<string[]>,
  options: CompilerOptions,
): Promise<PlatformTargets> {
  // Without `lib` and `target`, TypeScript uses its defaults, which the
  // default lib file names, such as `lib.es2025.full.d.ts`.
  const defaultLib = typescript.getDefaultLibFileName(options);
  const libFiles = options.lib ?? [defaultLib];
  const libs = await expand(libFiles.map(file => LIB_FILE.exec(file)?.groups?.name ?? file));
  let target = options.target === undefined ? undefined : targetToYear(typescript, options.target);
  if (target === undefined) {
    const name = LIB_FILE.exec(defaultLib)?.groups?.name ?? '';
    const year = /^es(?<year>\d{4})\.full$/u.exec(name)?.groups?.year;
    target = name === 'esnext.full' ? Infinity : year === undefined ? ES5_YEAR : Number(year);
  }
  return { libs, target, resolveJsonModule: options.resolveJsonModule === true };
}

/**
 * Removes "no inputs found" from the errors of a parsed configuration, which
 * does not affect the settings.
 *
 * @param errors - The diagnostics.
 * @returns The other diagnostics.
 */
function getConfigErrors(errors: readonly Diagnostic[]): Diagnostic[] {
  const NO_INPUTS_FOUND = 18_003;
  return errors.filter(error => error.code !== NO_INPUTS_FOUND);
}

/**
 * Reads the effective `lib`, `target` and `resolveJsonModule` of a TypeScript
 * configuration, following `extends`.
 *
 * @param typescript - The TypeScript compiler API.
 * @param expand - Expands libs into sub-libs.
 * @param config - A configuration file path or a package specifier, as in `extends`.
 * @param basePath - The directory to resolve `config` from.
 * @returns The effective settings, with `lib` expanded into ECMAScript sub-libs, or
 * `undefined` if the configuration file does not exist.
 * @throws {Error} If the configuration cannot be read.
 */
async function readConfiguredTargets(
  typescript: TypeScript,
  expand: (names: string[]) => Promise<string[]>,
  config: string,
  basePath: string,
): Promise<PlatformTargets | undefined> {
  // The TypeScript configuration API is synchronous.
  const parsed = typescript.parseJsonConfigFileContent({ extends: config, files: [] }, typescript.sys, basePath);
  const errors = getConfigErrors(parsed.errors);
  const messages = errors.map(error => typescript.flattenDiagnosticMessageText(error.messageText, ' '));
  // Only an error that names the configuration itself means that it does not exist, not one of a file it extends.
  const notFound = errors.every(
    (error, index) =>
      (error.code === FILE_NOT_FOUND && messages[index]?.includes(`'${config}'`)) ||
      (error.code === CANNOT_READ_FILE &&
        [`'${resolve(basePath, config)}'`, `'${resolve(basePath, config)}.json'`].some(file =>
          messages[index]?.includes(file),
        )),
  );
  if (notFound && errors.length > 0) return undefined;
  if (errors.length > 0) {
    throw new Error(`Invalid TypeScript configuration ${config}: ${messages.join('; ')}`);
  }
  return toTargets(typescript, expand, parsed.options);
}

/**
 * Reads a TypeScript configuration file with its settings and project
 * references.
 *
 * @param typescript - The TypeScript compiler API.
 * @param expand - Expands libs into sub-libs.
 * @param path - The absolute path of the configuration file.
 * @returns The settings, the referenced configuration files, the `types` and
 * whether the file is a solution that only references other configurations.
 * @throws {Error} If the configuration cannot be read.
 */
async function readTsconfig(
  typescript: TypeScript,
  expand: (names: string[]) => Promise<string[]>,
  path: string,
): Promise<TsconfigFile> {
  const { config, error } = typescript.readConfigFile(path, file => typescript.sys.readFile(file)) as {
    config: unknown;
    error?: Diagnostic;
  };
  const parsed = typescript.parseJsonConfigFileContent(config, typescript.sys, dirname(path), undefined, path);
  const errors = getConfigErrors(error ? [error, ...parsed.errors] : parsed.errors);
  if (errors.length > 0) {
    const messages = errors.map(entry => typescript.flattenDiagnosticMessageText(entry.messageText, ' '));
    throw new Error(`Invalid TypeScript configuration ${path}: ${messages.join('; ')}`);
  }
  const references = (parsed.projectReferences ?? []).map(reference =>
    typescript.resolveProjectReferencePath(reference),
  );
  const raw = (parsed.raw ?? {}) as { files?: unknown; include?: unknown };
  const solution =
    references.length > 0 && Array.isArray(raw.files) && raw.files.length === 0 && raw.include === undefined;
  return {
    targets: await toTargets(typescript, expand, parsed.options),
    references,
    types: parsed.options.types ?? [],
    solution,
  };
}
