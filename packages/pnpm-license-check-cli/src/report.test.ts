import { stripVTControlCharacters } from 'node:util';

import { checkLicenses, type LicensesReport } from '@simbo/pnpm-license-check';
import { describe, expect, it } from 'vitest';

import { formatReport } from './report.js';

const MIT: LicensesReport = { MIT: [{ name: 'a', versions: ['1.0.0', '2.0.0'], license: 'MIT' }] };
const ISC: LicensesReport = { ISC: [{ name: 'b', versions: ['1.0.0'], license: 'ISC' }] };
const GPL: LicensesReport = { 'GPL-3.0-only': [{ name: 'c', versions: ['3.0.0'], license: 'GPL-3.0-only' }] };

const REPORT: LicensesReport = {
  ...MIT,
  ...ISC,
  ...GPL,
  Unknown: [{ name: 'd', versions: ['0.1.0'], license: 'Unknown' }],
  'SEE LICENSE IN LICENSE': [{ name: 'e', versions: ['1.0.0'], license: 'SEE LICENSE IN LICENSE' }],
};

const report = (...args: Parameters<typeof checkLicenses>): string[] =>
  formatReport(checkLicenses(...args)).map(line => stripVTControlCharacters(line));

describe('formatReport()', () => {
  it('summarizes the licenses if all are allowed', () => {
    expect(report({ ...MIT, ...ISC }, { allow: ['MIT', 'ISC'] })).toEqual([
      '  2  MIT',
      '  1  ISC',
      '✔ All 3 package versions have allowed licenses.',
    ]);
  });

  it('mentions packages that are allowed by exception', () => {
    const lines = report(
      { ...MIT, ...GPL },
      { allow: ['MIT'], exceptions: [{ name: 'c', range: '3.x', reason: 'Approved.' }] },
    );

    expect(lines.at(-1)).toBe('✔ All 3 package versions have allowed licenses (1 by exception).');
  });

  it('summarizes the licenses if packages without a license are allowed by exception', () => {
    const lines = report(
      { ...MIT, Unknown: [{ name: 'd', versions: ['0.1.0'], license: 'Unknown' }] },
      { allow: ['MIT'], exceptions: [{ name: 'd', range: '*', reason: 'Licensed in its README.' }] },
    );

    expect(lines).toEqual([
      '  2  MIT',
      '  1  Unknown',
      '✔ All 3 package versions have allowed licenses (1 by exception).',
    ]);
  });

  it('lists all violations, stale exceptions and a hint for unknown licenses', () => {
    const lines = report(REPORT, {
      allow: ['MIT'],
      exceptions: [
        { name: 'b', range: '1.0.0', reason: 'Approved.' },
        { name: 'a', range: '*', reason: 'Was GPL.' },
        { name: 'z', range: '*', reason: 'Removed.' },
      ],
    });

    expect(lines).toEqual([
      '✖ 3 license violations:',
      '  c@3.0.0 GPL-3.0-only (not allowed)',
      '  d@0.1.0 Unknown (no license found)',
      '  e@1.0.0 SEE LICENSE IN LICENSE (not a valid SPDX expression)',
      '✖ 2 stale exceptions:',
      '  a@* (matches only packages with allowed licenses: Was GPL.)',
      '  z@* (matches no package: Removed.)',
      'pnpm found no license for 1 package version. Run "pnpm install" first if the installed modules are not current.',
    ]);
  });

  it('uses the singular for one violation or stale exception', () => {
    const lines = report(GPL, { allow: ['MIT'], exceptions: [{ name: 'z', range: '*', reason: 'Removed.' }] });

    expect(lines).toContain('✖ 1 license violation:');
    expect(lines).toContain('✖ 1 stale exception:');
  });
});
