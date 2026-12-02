import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { checkLicenses } from './check-licenses.js';
import type { LicensesReport } from './pnpm-license-check.types.js';
import { parseLicensesReport } from './report-schema.js';

const REPORT_JSON = await readFile(new URL('../tests/licenses-report.json', import.meta.url), 'utf8');
const REPORT = parseLicensesReport(JSON.parse(REPORT_JSON));

const ALLOW = ['MIT', 'ISC', 'CC-BY-3.0', 'PSF-2.0'];

/**
 * Creates a report with one entry per package.
 *
 * @param packages - The name, versions and license of each package.
 * @returns The report.
 */
function report(...packages: [name: string, versions: string[], license: string][]): LicensesReport {
  const result: LicensesReport = {};
  for (const [name, versions, license] of packages) {
    (result[license] ??= []).push({ name, versions, license });
  }
  return result;
}

describe('checkLicenses()', () => {
  it('reports every version of every package with its status', () => {
    const { packages } = checkLicenses(REPORT, { allow: ALLOW });

    expect(packages.map(({ name, version, status }) => `${name}@${version} ${status}`)).toEqual([
      'argparse@2.0.1 violation',
      'argparse@3.0.4 allowed',
      'classpath-lib@2.1.0 violation',
      'copyleft-lib@3.0.0 violation',
      'custom-license@1.4.2 violation',
      'lowercase-license@1.0.0 violation',
      'missing-license@5.2.1 violation',
      'proprietary-lib@0.9.0 violation',
      'semver@7.8.6 allowed',
      'spdx-ranges@2.1.1 allowed',
      'type-fest@4.41.0 allowed',
      'type-fest@5.10.0 allowed',
      'type-fest@6.0.3 allowed',
      'zod@4.6.7 allowed',
    ]);
  });

  it('reports all violations with license and reason', () => {
    const { passed, violations } = checkLicenses(REPORT, { allow: ALLOW });

    expect(passed).toBe(false);
    expect(violations).toEqual([
      { name: 'argparse', version: '2.0.1', license: 'Python-2.0', reason: 'not-allowed' },
      {
        name: 'classpath-lib',
        version: '2.1.0',
        license: 'GPL-2.0-only WITH Classpath-exception-2.0',
        reason: 'not-allowed',
      },
      { name: 'copyleft-lib', version: '3.0.0', license: 'GPL-3.0-only', reason: 'not-allowed' },
      { name: 'custom-license', version: '1.4.2', license: 'SEE LICENSE IN LICENSE.md', reason: 'invalid' },
      { name: 'lowercase-license', version: '1.0.0', license: 'mit', reason: 'invalid' },
      { name: 'missing-license', version: '5.2.1', license: 'Unknown', reason: 'unknown' },
      { name: 'proprietary-lib', version: '0.9.0', license: 'UNLICENSED', reason: 'invalid' },
    ]);
  });

  it('allows OR expressions with one allowed alternative', () => {
    expect(checkLicenses(report(['a', ['1.0.0'], '(MIT OR CC0-1.0)']), { allow: ['MIT'] }).passed).toBe(true);
    expect(checkLicenses(report(['a', ['1.0.0'], '(MIT OR CC0-1.0)']), { allow: ['CC0-1.0'] }).passed).toBe(true);
    expect(checkLicenses(report(['a', ['1.0.0'], '(MIT OR CC0-1.0)']), { allow: ['ISC'] }).passed).toBe(false);
  });

  it('allows AND expressions only if all parts are allowed', () => {
    const input = report(['a', ['1.0.0'], '(MIT AND CC-BY-3.0)']);

    expect(checkLicenses(input, { allow: ['MIT', 'CC-BY-3.0'] }).passed).toBe(true);
    expect(checkLicenses(input, { allow: ['MIT'] }).violations).toEqual([
      { name: 'a', version: '1.0.0', license: '(MIT AND CC-BY-3.0)', reason: 'not-allowed' },
    ]);
  });

  it('allows WITH exceptions only if the allowed licenses contain them', () => {
    const input = report(['a', ['1.0.0'], 'GPL-2.0-only WITH Classpath-exception-2.0']);

    expect(checkLicenses(input, { allow: ['GPL-2.0-only'] }).passed).toBe(false);
    expect(checkLicenses(input, { allow: ['GPL-2.0-only WITH Classpath-exception-2.0'] }).passed).toBe(true);
  });

  it('checks the license field, not the key it is grouped under', () => {
    const input: LicensesReport = { MIT: [{ name: 'a', versions: ['1.0.0'], license: 'GPL-3.0-only' }] };

    expect(checkLicenses(input, { allow: ['MIT'] }).violations).toEqual([
      { name: 'a', version: '1.0.0', license: 'GPL-3.0-only', reason: 'not-allowed' },
    ]);
  });

  it('allows violating packages that match an exception', () => {
    const exception = { name: 'copyleft-lib', range: '^3.0.0', reason: 'Used as a separate program.' };

    const { packages, violations, staleExceptions } = checkLicenses(REPORT, { allow: ALLOW, exceptions: [exception] });

    expect(packages.find(({ name }) => name === 'copyleft-lib')).toEqual({
      name: 'copyleft-lib',
      version: '3.0.0',
      license: 'GPL-3.0-only',
      status: 'excepted',
      reason: 'not-allowed',
      exception,
    });
    expect(violations.map(({ name }) => name)).not.toContain('copyleft-lib');
    expect(staleExceptions).toEqual([]);
  });

  it('applies exceptions only to the versions in their range, prereleases included', () => {
    const input = report(['a', ['1.0.0', '2.0.0-beta.1', '2.0.0', '3.0.0'], 'GPL-3.0-only']);
    const exception = { name: 'a', range: '>=1.0.0 <3.0.0', reason: 'Approved.' };

    const { violations, packages } = checkLicenses(input, { allow: ['MIT'], exceptions: [exception] });

    expect(packages.map(({ version, status }) => `${version} ${status}`)).toEqual([
      '1.0.0 excepted',
      '2.0.0-beta.1 excepted',
      '2.0.0 excepted',
      '3.0.0 violation',
    ]);
    expect(violations).toHaveLength(1);
  });

  it('passes with exceptions for all violations', () => {
    const input = report(['a', ['1.0.0'], 'Unknown'], ['b', ['2.0.0'], 'MIT']);

    const result = checkLicenses(input, {
      allow: ['MIT'],
      exceptions: [{ name: 'a', range: '1.x', reason: 'Licensed in its README.' }],
    });

    expect(result.passed).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it('reports exceptions that match no package', () => {
    const exception = { name: 'removed-lib', range: '*', reason: 'Was approved.' };

    const { passed, staleExceptions } = checkLicenses(report(['a', ['1.0.0'], 'MIT']), {
      allow: ['MIT'],
      exceptions: [exception],
    });

    expect(passed).toBe(false);
    expect(staleExceptions).toEqual([{ exception, reason: 'unmatched' }]);
  });

  it('reports exceptions that no longer match a version', () => {
    const exception = { name: 'a', range: '^1.0.0', reason: 'Was approved.' };

    const { staleExceptions } = checkLicenses(report(['a', ['2.0.0'], 'GPL-3.0-only']), {
      allow: ['MIT'],
      exceptions: [exception],
    });

    expect(staleExceptions).toEqual([{ exception, reason: 'unmatched' }]);
  });

  it('reports exceptions that match only allowed packages', () => {
    const exception = { name: 'a', range: '*', reason: 'Was GPL before.' };

    const { passed, staleExceptions } = checkLicenses(report(['a', ['1.0.0'], 'MIT']), {
      allow: ['MIT'],
      exceptions: [exception],
    });

    expect(passed).toBe(false);
    expect(staleExceptions).toEqual([{ exception, reason: 'unnecessary' }]);
  });

  it('never matches versions that are not semver versions with exceptions', () => {
    const exception = { name: 'a', range: '*', reason: 'Approved.' };

    const { violations, staleExceptions } = checkLicenses(report(['a', ['file:deps/a'], 'GPL-3.0-only']), {
      allow: ['MIT'],
      exceptions: [exception],
    });

    expect(violations).toHaveLength(1);
    expect(staleExceptions).toEqual([{ exception, reason: 'unmatched' }]);
  });

  it('counts the package versions per license and those without a license', () => {
    const { summary, unknown } = checkLicenses(REPORT, { allow: ALLOW });

    expect(Object.entries(summary)).toEqual([
      ['(MIT OR CC0-1.0)', 3],
      ['(MIT AND CC-BY-3.0)', 1],
      ['GPL-2.0-only WITH Classpath-exception-2.0', 1],
      ['GPL-3.0-only', 1],
      ['ISC', 1],
      ['mit', 1],
      ['MIT', 1],
      ['PSF-2.0', 1],
      ['Python-2.0', 1],
      ['SEE LICENSE IN LICENSE.md', 1],
      ['Unknown', 1],
      ['UNLICENSED', 1],
    ]);
    expect(unknown).toBe(1);
  });

  it('counts a package version listed twice once', () => {
    const input: LicensesReport = {
      MIT: [
        { name: 'a', versions: ['1.0.0'], license: 'MIT' },
        { name: 'a', versions: ['1.0.0'], license: 'MIT' },
      ],
    };

    expect(checkLicenses(input, { allow: ['MIT'] }).packages).toHaveLength(1);
  });

  it('passes an empty report', () => {
    expect(checkLicenses({}, { allow: ['MIT'] })).toEqual({
      passed: true,
      packages: [],
      violations: [],
      staleExceptions: [],
      summary: {},
      unknown: 0,
    });
  });

  it('rejects invalid options', () => {
    expect(() => checkLicenses({}, { allow: [] })).toThrow();
  });
});
