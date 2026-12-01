import { ES_MAPPING_FLOOR, ES5_YEAR, JSON_MODULES_FEATURES, LIB_FEATURES, SYNTAX_FEATURES } from './es-mapping.js';
import type { CompatData, Platform, PlatformTargets } from './platform-check.types.js';
import { formatTarget } from './typescript-libs.js';

/**
 * Returns the ECMAScript version of a sub-lib as a year.
 *
 * @param lib - The sub-lib, such as `es2024.promise`.
 * @returns The year, `2009` for `es5`.
 */
export function getLibYear(lib: string): number {
  const year = /^es(?<year>\d{4})\b/u.exec(lib)?.groups?.year;
  return year === undefined ? ES5_YEAR : Number(year);
}

/**
 * Derives the TypeScript settings that an environment supports.
 *
 * @param platform - The environment.
 * @param nodeVersion - The lowest supported Node.js version; required for `node` and `universal`.
 * @param compatData - The compatibility checks.
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @returns The libs, the target and whether JSON modules are supported.
 * @throws {Error} If `nodeVersion` is missing for `node` or `universal`.
 */
export function getExpectedTargets(
  platform: Platform,
  nodeVersion: string | undefined,
  compatData: CompatData,
  esLibs: string[],
): PlatformTargets {
  if (platform !== 'browser' && nodeVersion === undefined) {
    throw new Error(`The ${platform} environment requires a Node.js version from engines.node`);
  }
  const isSupported = (key: string): boolean =>
    (platform === 'node' || compatData.isWidelyAvailable(key)) &&
    (platform === 'browser' || compatData.isSupportedByNode(key, nodeVersion ?? ''));

  const libs = esLibs.filter(lib => {
    if (getLibYear(lib) < ES_MAPPING_FLOOR) return true;
    const keys = LIB_FEATURES[lib];
    return keys?.every(key => isSupported(key)) ?? false;
  });

  let target = ES_MAPPING_FLOOR - 1;
  const syntax = Object.entries(SYNTAX_FEATURES).toSorted(([a], [b]) => Number(a) - Number(b));
  for (const [year, keys = []] of syntax) {
    if (keys.some(key => !isSupported(key))) break;
    target = Number(year);
  }

  return { libs, target, resolveJsonModule: JSON_MODULES_FEATURES.every(key => isSupported(key)) };
}

/**
 * Finds the ECMAScript sub-libs and versions that TypeScript knows but the
 * mapping does not cover.
 *
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @param targets - The ECMAScript versions that TypeScript accepts as `target`.
 * @returns The unmapped sub-libs and versions.
 */
export function getUnmapped(esLibs: string[], targets: number[]): { libs: string[]; targets: number[] } {
  return {
    libs: esLibs.filter(lib => getLibYear(lib) >= ES_MAPPING_FLOOR && LIB_FEATURES[lib] === undefined),
    targets: targets.filter(year => year >= ES_MAPPING_FLOOR && SYNTAX_FEATURES[year] === undefined),
  };
}

/**
 * Finds the keys of the mapping that the installed browser-compat-data or
 * web-features do not know or have no data for.
 *
 * @param compatData - The compatibility checks.
 * @returns The unknown keys, sorted.
 */
export function getUnknownKeys(compatData: CompatData): string[] {
  const keys = [
    ...Object.values(LIB_FEATURES).flat(),
    ...Object.values(SYNTAX_FEATURES).flat(),
    ...JSON_MODULES_FEATURES,
  ].filter(key => key !== undefined);
  return [...new Set(keys)].filter(key => !compatData.isKnown(key)).toSorted((a, b) => a.localeCompare(b));
}

/**
 * Formats ECMAScript sub-libs compactly: the highest version whose sub-libs are
 * all included, followed by the included sub-libs of newer versions.
 *
 * @param libs - The included sub-libs.
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @returns The formatted libs, such as `ES2023 + es2024.object, es2024.promise`.
 */
export function formatLibs(libs: string[], esLibs: string[]): string {
  const years = [...new Set(esLibs.map(lib => getLibYear(lib)))].toSorted((a, b) => a - b);
  let complete: number | undefined;
  for (const year of years) {
    if (esLibs.some(lib => getLibYear(lib) === year && !libs.includes(lib))) break;
    complete = year;
  }
  const rest = libs.filter(lib => complete === undefined || getLibYear(lib) > complete);
  const base = complete === undefined ? [] : [formatTarget(complete)];
  return [...base, rest.join(', ')].filter(part => part !== '').join(' + ');
}
