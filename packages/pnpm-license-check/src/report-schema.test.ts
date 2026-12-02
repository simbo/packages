import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { parseLicensesReport } from './report-schema.js';

const REPORT: unknown = JSON.parse(await readFile(new URL('../tests/licenses-report.json', import.meta.url), 'utf8'));

describe('parseLicensesReport()', () => {
  it('parses the output of pnpm and keeps further fields', () => {
    const report = parseLicensesReport(REPORT);

    expect(report['(MIT OR CC0-1.0)']).toEqual([
      expect.objectContaining({
        name: 'type-fest',
        versions: ['4.41.0', '5.10.0', '6.0.3'],
        license: '(MIT OR CC0-1.0)',
        description: 'A collection of essential TypeScript types',
      }),
    ]);
  });

  it('parses an empty report', () => {
    expect(parseLicensesReport({})).toEqual({});
  });

  it.each([
    ['an array', []],
    ['a list that is not an array', { MIT: { name: 'a' } }],
    ['an entry without versions', { MIT: [{ name: 'a', license: 'MIT' }] }],
    ['an entry with empty versions', { MIT: [{ name: 'a', versions: [], license: 'MIT' }] }],
    ['an entry without a license', { MIT: [{ name: 'a', versions: ['1.0.0'] }] }],
    ['the format of pnpm 8', { MIT: [{ name: 'a', version: '1.0.0', path: '/a', license: 'MIT' }] }],
  ])('rejects %s', (_, input) => {
    expect(() => parseLicensesReport(input)).toThrow('Unexpected format of the pnpm licenses report');
  });
});
