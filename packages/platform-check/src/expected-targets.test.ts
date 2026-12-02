import { describe, expect, it } from 'vitest';

import { ES_MAPPING_FLOOR, LIB_FEATURES, SYNTAX_FEATURES } from './es-mapping.js';
import { formatLibs, getExpectedTargets, getLibYear, getUnknownKeys, getUnmapped } from './expected-targets.js';
import type { CompatData } from './platform-check.types.js';

/**
 * Creates compatibility checks in which browsers lack some features and
 * Node.js supports features from a version on.
 *
 * @param browserMissing - Keys that are not widely available.
 * @param nodeMissing - Keys that Node.js 24 lacks.
 * @returns The compatibility checks.
 */
function createCompat(browserMissing: readonly string[], nodeMissing: readonly string[] = []): CompatData {
  return {
    isKnown: key => key !== 'javascript.builtins.Array.at',
    isWidelyAvailable: key => !browserMissing.includes(key),
    isSupportedByNode: (key, version) => !nodeMissing.includes(key) || Number(version.split('.', 1)[0]) >= 26,
  };
}

const ES_LIBS = ['es5', 'es2021.string', 'es2024.promise', 'es2025.collection', 'es2099.unknown'];
const SET_METHODS = LIB_FEATURES['es2025.collection'] ?? [];
const REGEXP_V = SYNTAX_FEATURES[2024] ?? [];
const JSON_MODULES = 'javascript.statements.import.import_attributes.type_json';

describe('getExpectedTargets()', () => {
  it('assumes sub-libs older than the mapping and skips unmapped ones', () => {
    const { libs } = getExpectedTargets('browser', undefined, createCompat([]), ES_LIBS);

    expect(libs).toEqual(['es5', 'es2021.string', 'es2024.promise', 'es2025.collection']);
  });

  it('leaves out sub-libs with a missing feature', () => {
    const compat = createCompat([SET_METHODS[0] ?? '']);

    expect(getExpectedTargets('browser', undefined, compat, ES_LIBS).libs).not.toContain('es2025.collection');
    expect(getExpectedTargets('node', '24.15.0', compat, ES_LIBS).libs).toContain('es2025.collection');
  });

  it('raises the target up to the first version with missing syntax', () => {
    const compat = createCompat(REGEXP_V);

    expect(getExpectedTargets('browser', undefined, compat, ES_LIBS).target).toBe(2023);
    expect(getExpectedTargets('node', '24.15.0', compat, ES_LIBS).target).toBe(2025);
  });

  it('falls back below the mapping if its first version is missing', () => {
    const compat = createCompat(SYNTAX_FEATURES[ES_MAPPING_FLOOR]?.slice(0, 1) ?? []);

    expect(getExpectedTargets('browser', undefined, compat, ES_LIBS).target).toBe(ES_MAPPING_FLOOR - 1);
  });

  it('requires both environments for universal', () => {
    const compat = createCompat([JSON_MODULES], SET_METHODS);

    expect(getExpectedTargets('universal', '24.15.0', compat, ES_LIBS)).toEqual({
      libs: ['es5', 'es2021.string', 'es2024.promise'],
      target: 2025,
      resolveJsonModule: false,
    });
    expect(getExpectedTargets('node', '26.0.0', compat, ES_LIBS).resolveJsonModule).toBe(true);
  });

  it('requires a Node.js version for node and universal', () => {
    expect(() => getExpectedTargets('node', undefined, createCompat([]), ES_LIBS)).toThrow(
      'The node environment requires a Node.js version from engines.node',
    );
  });
});

describe('getUnmapped()', () => {
  it('finds sub-libs and targets from the mapping floor on that the mapping lacks', () => {
    expect(getUnmapped(ES_LIBS, [2021, 2025, 2099])).toEqual({ libs: ['es2099.unknown'], targets: [2099] });
  });
});

describe('getUnknownKeys()', () => {
  it('lists the keys of the mapping that the data does not know', () => {
    expect(getUnknownKeys(createCompat([]))).toEqual(['javascript.builtins.Array.at']);
  });
});

describe('getLibYear()', () => {
  it('returns the version of a sub-lib', () => {
    expect(getLibYear('es2024.promise')).toBe(2024);
    expect(getLibYear('es5')).toBe(2009);
  });
});

describe('formatLibs()', () => {
  const esLibs = ['es5', 'es2023.array', 'es2024.object', 'es2024.promise', 'es2025.collection'];

  it('names the highest complete version and the newer sub-libs', () => {
    expect(formatLibs(['es5', 'es2023.array', 'es2024.promise'], esLibs)).toBe('ES2023 + es2024.promise');
  });

  it('names only the version if all sub-libs up to it are included', () => {
    expect(formatLibs(esLibs, esLibs)).toBe('ES2025');
  });

  it('lists the sub-libs if no version is complete', () => {
    expect(formatLibs(['es2023.array'], esLibs)).toBe('es2023.array');
  });
});
