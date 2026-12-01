import { stripVTControlCharacters } from 'node:util';

import { describe, expect, it } from 'vitest';

import { RESULT } from '../tests/fixture.js';

import { formatReport, groupFindings } from './report.js';

const ES_LIBS = ['es5', 'es2025.promise'];

const format = (result = RESULT): string[] => formatReport(result, ES_LIBS).map(line => stripVTControlCharacters(line));

describe('groupFindings()', () => {
  it('groups findings with the same check, change and message', () => {
    const finding = { check: 'engines', change: 'add', message: 'm' } as const;

    expect(
      groupFindings([
        { ...finding, subject: 'a' },
        { ...finding, check: 'types-node', subject: 'a' },
        { ...finding, subject: 'b' },
      ]),
    ).toEqual([
      { ...finding, subjects: ['a', 'b'] },
      { ...finding, check: 'types-node', subjects: ['a'] },
    ]);
  });
});

describe('formatReport()', () => {
  it('summarizes the supported environments and data', () => {
    expect(format()).toEqual([
      'Node.js  maintained 22, 24, 26 · dropped 22 · Active LTS 26 · lowest supported 24.15.0',
      'node  target ES2025 · lib ES2025 · JSON modules yes',
      'browser  target ES2024 · lib ES5 · JSON modules no',
      'Data  web-features 3.48.0 · caniuse-lite 1.0.30001826 (1.0.30001829 available)',
      '',
      '✔ Everything is current.',
    ]);
  });

  it('lists the grouped findings with their subjects', () => {
    const lines = format({
      ...RESULT,
      node: { ...RESULT.node, dropped: [], activeLts: undefined, lowestVersion: undefined },
      findings: [
        { check: 'engines', change: 'add', message: 'covers no Node.js 22', subject: 'package.json' },
        { check: 'engines', change: 'add', message: 'covers no Node.js 22', subject: 'packages/a/package.json' },
      ],
    });

    expect(lines[0]).toBe('Node.js  maintained 22, 24, 26 · Active LTS none · lowest supported unknown');
    expect(lines.slice(-4)).toEqual([
      '✖ 2 findings:',
      '  add covers no Node.js 22',
      '    package.json',
      '    packages/a/package.json',
    ]);
  });

  it('counts a single finding', () => {
    const lines = format({
      ...RESULT,
      findings: [{ check: 'nvmrc', change: 'update', message: 'm', subject: '.nvmrc' }],
    });

    expect(lines).toContain('✖ 1 finding:');
  });
});
