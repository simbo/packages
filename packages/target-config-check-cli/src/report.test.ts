import { stripVTControlCharacters } from 'node:util';

import { describe, expect, it } from 'vitest';

import { RESULT } from '../tests/fixture.js';

import { formatReport } from './report.js';

const format = (result = RESULT): string[] => formatReport(result).map(line => stripVTControlCharacters(line));

describe('formatReport()', () => {
  it('groups the findings by package and summarizes them', () => {
    expect(format()).toEqual([
      'packages/a',
      '  tsconfig.json · must extend @simbo/tsconfig/universal (found @simbo/tsconfig/node)',
      '  package.json · `sideEffects` must be declared for the universal target',
      'packages/b',
      '  eslint.config.ts · must use only the browser configurations of @simbo/eslint-config (found node)',
      '',
      '✖ 3 findings in 2 packages of 3 checked.',
      'Skipped private packages without a target: packages/meta',
    ]);
  });

  it('reports packages that match their targets', () => {
    expect(format({ ...RESULT, workspaces: RESULT.workspaces.slice(0, 1), findings: [] })).toEqual([
      '✔ 1 package matches its target.',
    ]);
  });

  it('reports several packages that match their targets', () => {
    expect(format({ ...RESULT, findings: [] })).toEqual([
      '✔ 3 packages match their targets.',
      'Skipped private packages without a target: packages/meta',
    ]);
  });

  it('counts a single finding', () => {
    expect(format({ ...RESULT, findings: RESULT.findings.slice(2) }).at(-2)).toBe(
      '✖ 1 finding in 1 package of 3 checked.',
    );
  });
});
