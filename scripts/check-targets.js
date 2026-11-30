/**
 * Checks that every workspace is configured for the environment it targets.
 *
 * Run from the repository root after building `@simbo/monorepo-utils`:
 * `node scripts/check-targets.js` derives the target of each public workspace
 * from its `package.json`: `engines.node` alone is `node`, `browserslist` alone
 * is `browser`, both are `universal`. It then checks that the TypeScript
 * configurations extend `@simbo/tsconfig/<target>` (or `vite` or `vue` for `browser`), that `eslint.config.ts`
 * uses only the `<target>` configurations of `@simbo/eslint-config`, that
 * `vitest.config.ts` runs `node` and `universal` workspaces in the `node`
 * environment, that `browserslist` starts with
 * `extends @simbo/browserslist-config`, and that `browser` and `universal`
 * workspaces declare `sideEffects` for bundlers. Configuration files that a workspace
 * does not have are not checked. A failed check exits with status 1; importing
 * the module has no CLI side effects.
 */
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';

import typescript from 'typescript';

// A relative import, because a root dependency on a library would break the Turbo boundaries.
import { readWorkspaces } from '../packages/monorepo-utils/dist/index.js';

import { isRecord, parseManifest } from './release-package.js';

/**
 * @typedef {'node' | 'browser' | 'universal'} Target
 */

const TSCONFIG_FILES = ['tsconfig.json', 'tsconfig.build.json'];

/**
 * The `@simbo/tsconfig` presets that each target may extend.
 *
 * @type {Record<Target, string[]>}
 */
const TSCONFIG_PRESETS = { node: ['node'], browser: ['browser', 'vite', 'vue'], universal: ['universal'] };
const TSCONFIG_PRESET = /^@simbo\/tsconfig\/(?<preset>[\w-]+)$/;
const ESLINT_CONFIG_USAGE = /\b\w*[Cc]onfigs\.(?<target>node|browser|universal)\b/g;
const VITEST_ENVIRONMENT = /\benvironment:\s*['"](?<environment>[\w-]+)['"]/;
const BROWSERSLIST_EXTENDS = /^extends @simbo\/browserslist-config(?:\/[\w-]+)?$/;

/**
 * Derives the target of a workspace from its manifest.
 *
 * @param {Record<string, unknown>} manifest - The parsed `package.json`.
 * @returns {Target | undefined} The target, or `undefined` if the manifest declares neither environment.
 */
export function getTarget(manifest) {
  const node = isRecord(manifest.engines) && typeof manifest.engines.node === 'string';
  const browser = manifest.browserslist !== undefined;
  if (node && browser) return 'universal';
  return node ? 'node' : browser ? 'browser' : undefined;
}

/**
 * Reads a file if it exists.
 *
 * @param {string} path - The file path.
 * @returns {Promise<string | undefined>} The file content, or `undefined` if the file does not exist.
 * @throws {Error} If the file exists but cannot be read.
 */
async function readOptional(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return;
    throw error;
  }
}

/**
 * Collects the `@simbo/tsconfig` presets that a TypeScript configuration
 * extends, following relative `extends` into local files.
 *
 * @param {string} path - The configuration file.
 * @param {string} text - The content of the configuration file.
 * @returns {Promise<string[]>} The preset names, such as `node`.
 * @throws {Error} If a configuration cannot be parsed.
 */
async function getTsconfigPresets(path, text) {
  const result = typescript.parseConfigFileTextToJson(path, text);
  const config = /** @type {unknown} */ (result.config);
  const { error } = result;
  if (error) {
    throw new Error(
      `Invalid TypeScript configuration ${path}: ${typescript.flattenDiagnosticMessageText(error.messageText, ' ')}`,
    );
  }
  const value = isRecord(config) ? config.extends : undefined;
  /**
   * @type {unknown[]}
   */
  const entries = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
  /**
   * @type {string[]}
   */
  const presets = [];
  for (const entry of entries) {
    if (typeof entry !== 'string') continue;
    const preset = TSCONFIG_PRESET.exec(entry)?.groups?.preset;
    if (preset) {
      presets.push(preset);
    } else if (entry.startsWith('.')) {
      const local = resolve(dirname(path), entry);
      const localPath = local.endsWith('.json') ? local : `${local}.json`;
      presets.push(...(await getTsconfigPresets(localPath, await readFile(localPath, 'utf8'))));
    }
  }
  return presets;
}

/**
 * Describes what a configuration uses instead of the expected target.
 *
 * @param {string[]} found - The targets or presets found.
 * @param {string} prefix - A prefix for each found value.
 * @returns {string} A suffix for a problem message, empty if nothing was found.
 */
function describeFound(found, prefix) {
  return found.length === 0 ? '' : ` (found ${found.map(value => `${prefix}${value}`).join(', ')})`;
}

/**
 * Checks that a workspace extends the shared Browserslist configuration in its manifest.
 *
 * @param {Record<string, unknown>} manifest - The parsed `package.json`.
 * @param {string} directory - The workspace directory.
 * @returns {Promise<string[]>} The problems found.
 */
async function checkBrowserslist(manifest, directory) {
  /**
   * @type {string[]}
   */
  const problems = [];
  if (manifest.browserslist !== undefined) {
    /**
     * @type {unknown[]}
     */
    const queries = Array.isArray(manifest.browserslist) ? manifest.browserslist : [];
    if (typeof queries[0] !== 'string' || !BROWSERSLIST_EXTENDS.test(queries[0])) {
      problems.push('`browserslist` must be an array that starts with `extends @simbo/browserslist-config`');
    }
  }
  if ((await readOptional(join(directory, '.browserslistrc'))) !== undefined) {
    problems.push('declare `browserslist` in package.json instead of .browserslistrc');
  }
  return problems;
}

/**
 * Checks that the TypeScript configurations of a workspace extend the preset of its target.
 *
 * @param {string} directory - The workspace directory.
 * @param {Target} target - The workspace target.
 * @returns {Promise<string[]>} The problems found.
 * @throws {Error} If a TypeScript configuration cannot be parsed.
 */
async function checkTsconfigs(directory, target) {
  /**
   * @type {string[]}
   */
  const problems = [];
  for (const file of TSCONFIG_FILES) {
    const path = join(directory, file);
    const text = await readOptional(path);
    if (text === undefined) continue;
    const presets = (await getTsconfigPresets(path, text)).filter(preset => preset !== 'base');
    const allowed = TSCONFIG_PRESETS[target];
    if (presets.length === 1 && allowed.includes(presets[0])) continue;
    const expected = allowed.map(preset => `@simbo/tsconfig/${preset}`).join(' or ');
    problems.push(`${file} must extend ${expected}${describeFound(presets, '@simbo/tsconfig/')}`);
  }
  return problems;
}

/**
 * Checks that the ESLint configuration of a workspace uses only the configurations of its target.
 *
 * @param {string} directory - The workspace directory.
 * @param {Target} target - The workspace target.
 * @returns {Promise<string[]>} The problems found.
 */
async function checkEslintConfig(directory, target) {
  const text = await readOptional(join(directory, 'eslint.config.ts'));
  if (text === undefined) return [];
  const usages = [...new Set([...text.matchAll(ESLINT_CONFIG_USAGE)].map(match => match.groups?.target ?? ''))];
  return usages.length === 1 && usages[0] === target
    ? []
    : [
        `eslint.config.ts must use only the ${target} configurations of @simbo/eslint-config${describeFound(usages, '')}`,
      ];
}

/**
 * Checks that the Vitest configuration of a `node` or `universal` workspace uses the `node` environment.
 *
 * @param {string} directory - The workspace directory.
 * @param {Target} target - The workspace target.
 * @returns {Promise<string[]>} The problems found.
 */
async function checkVitestConfig(directory, target) {
  if (target === 'browser') return [];
  const text = await readOptional(join(directory, 'vitest.config.ts'));
  return text === undefined || VITEST_ENVIRONMENT.exec(text)?.groups?.environment === 'node'
    ? []
    : [`vitest.config.ts must set \`environment: 'node'\` for the ${target} target`];
}

/**
 * Checks that a `browser` or `universal` workspace tells bundlers whether its
 * modules have side effects. Any value is accepted, because a package that
 * ships CSS must list it as a side effect.
 *
 * @param {Record<string, unknown>} manifest - The parsed `package.json`.
 * @param {Target} target - The workspace target.
 * @returns {string[]} The problems found.
 */
function checkSideEffects(manifest, target) {
  return target === 'node' || manifest.sideEffects !== undefined
    ? []
    : [`\`sideEffects\` must be declared in package.json for the ${target} target`];
}

/**
 * Checks the configuration files of a workspace against its target.
 *
 * @param {string} directory - The workspace directory.
 * @returns {Promise<string[]>} The problems found, empty if the workspace matches its target.
 * @throws {Error} If a manifest or TypeScript configuration cannot be parsed.
 */
export async function checkWorkspaceTarget(directory) {
  const manifest = parseManifest(await readFile(join(directory, 'package.json'), 'utf8'));
  const target = getTarget(manifest);
  if (!target) return ['declares neither `engines.node` nor `browserslist` in package.json'];
  const results = await Promise.all([
    checkBrowserslist(manifest, directory),
    Promise.resolve(checkSideEffects(manifest, target)),
    checkTsconfigs(directory, target),
    checkEslintConfig(directory, target),
    checkVitestConfig(directory, target),
  ]);
  return results.flat();
}

/**
 * Checks every public workspace of the monorepo against its target.
 *
 * @param {string} [root] - A directory inside the monorepo.
 * @returns {Promise<{ checked: number; problems: string[] }>} The number of checked workspaces and the problems found, each prefixed with the workspace path.
 */
export async function checkTargets(root = process.cwd()) {
  const workspaces = (await readWorkspaces({ workingDir: root })).filter(workspace => !workspace.private);
  const results = await Promise.all(
    workspaces.map(async workspace =>
      (await checkWorkspaceTarget(workspace.absolutePath)).map(problem => `${workspace.relativePath}: ${problem}`),
    ),
  );
  return { checked: workspaces.length, problems: results.flat() };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  try {
    const { checked, problems } = await checkTargets();
    if (problems.length > 0) {
      process.stderr.write(`Workspaces do not match their targets:\n${problems.join('\n')}\n`);
      process.exitCode = 1;
    } else {
      process.stdout.write(`✅ ${checked} workspaces match their targets.\n`);
    }
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
