import { describe, expect, it } from 'vitest';

import { SCHEDULE } from '../tests/fixture.js';

import { checkEngines, checkNvmrc, checkTypesNode, getNvmrcLine } from './node-checks.js';

const DATE = new Date('2026-12-01');

describe('checkEngines()', () => {
  it('accepts a range that covers exactly the maintained lines', () => {
    expect(checkEngines('package.json', '^22.12.0 || ^24.15.0 || >=26.0.0', SCHEDULE, DATE)).toEqual([]);
  });

  it('reports a maintained line that the range does not cover', () => {
    expect(checkEngines('package.json', '^24.15.0 || >=26.0.0', SCHEDULE, DATE)).toEqual([
      {
        check: 'engines',
        subject: 'package.json',
        change: 'add',
        message: 'engines.node ^24.15.0 || >=26.0.0 does not cover the maintained Node.js 22',
      },
    ]);
  });

  it('reports a line that reached its end of life', () => {
    const findings = checkEngines('package.json', '>=20.0.0', SCHEDULE, DATE);

    expect(findings.map(({ change, message }) => [change, message])).toEqual([
      ['remove', 'engines.node >=20.0.0 still covers Node.js 20, which reached its end of life on 2026-04-30'],
      ['remove', 'engines.node >=20.0.0 still covers Node.js 23, which reached its end of life on 2025-06-01'],
    ]);
  });

  it('ignores dropped lines while they are maintained', () => {
    expect(checkEngines('package.json', '^24.15.0 || >=26.0.0', SCHEDULE, DATE, [22])).toEqual([]);
  });

  it('ignores release lines that have not started', () => {
    expect(checkEngines('package.json', '^22.12.0 || ^24.15.0 || ^26.0.0', SCHEDULE, DATE)).toEqual([]);
  });

  it('reports an invalid range', () => {
    expect(checkEngines('package.json', 'latest', SCHEDULE, DATE)).toEqual([
      expect.objectContaining({ check: 'engines', change: 'update' }),
    ]);
  });
});

describe('checkTypesNode()', () => {
  const support = { maintained: [24, 26], activeLts: 26 };

  it('accepts the lowest maintained major', () => {
    expect(checkTypesNode('package.json', '^24.19.2', support)).toEqual([]);
  });

  it('reports a newer major', () => {
    expect(checkTypesNode('package.json', '^26.0.0', support)).toEqual([
      {
        check: 'types-node',
        subject: 'package.json',
        change: 'lower',
        message: '@types/node ^26.0.0 does not follow the lowest maintained Node.js 24',
      },
    ]);
  });

  it('reports an older major', () => {
    expect(checkTypesNode('package.json', '^22.0.0', support)).toEqual([expect.objectContaining({ change: 'raise' })]);
  });

  it('reports a range that is not a version range', () => {
    expect(checkTypesNode('package.json', 'latest', support)).toEqual([expect.objectContaining({ change: 'update' })]);
  });

  it('skips specifiers with a protocol', () => {
    for (const specifier of ['catalog:', 'catalog:node', 'workspace:*', 'npm:@types/node@^22.0.0']) {
      expect(checkTypesNode('package.json', specifier, support)).toEqual([]);
    }
  });
});

describe('checkNvmrc()', () => {
  const support = { maintained: [24, 26], activeLts: 26 };

  it('accepts a version of the Active LTS line', () => {
    expect(checkNvmrc('.nvmrc', '26.13.1\n', support, 26)).toEqual([]);
    expect(checkNvmrc('.nvmrc', 'v26', support, 26)).toEqual([]);
  });

  it('reports another line', () => {
    expect(checkNvmrc('.nvmrc', '24.15.0\n', support, 26)).toEqual([
      {
        check: 'nvmrc',
        subject: '.nvmrc',
        change: 'update',
        message: '.nvmrc 24.15.0 is not the Active LTS Node.js 26',
      },
    ]);
  });

  it('ignores aliases', () => {
    expect(checkNvmrc('.nvmrc', 'lts/*', support, 26)).toEqual([]);
  });

  it('ignores the file while there is no Active LTS line', () => {
    expect(checkNvmrc('.nvmrc', '24.15.0', { maintained: [24, 26], activeLts: undefined }, undefined)).toEqual([]);
  });

  it('expects another line if the Active LTS line is dropped', () => {
    expect(checkNvmrc('.nvmrc', '24.21.0\n', support, 24)).toEqual([]);
    expect(checkNvmrc('.nvmrc', '26.13.1\n', support, 24)).toEqual([
      {
        check: 'nvmrc',
        subject: '.nvmrc',
        change: 'update',
        message: '.nvmrc 26.13.1 is not the highest supported LTS Node.js 24',
      },
    ]);
  });

  it('ignores the file without an expected line', () => {
    expect(checkNvmrc('.nvmrc', '24.15.0', support, undefined)).toEqual([]);
  });
});

describe('getNvmrcLine()', () => {
  const date = new Date('2026-12-01');
  const support = { maintained: [22, 24, 26], activeLts: 26 };

  it('expects the Active LTS line', () => {
    expect(getNvmrcLine(SCHEDULE, date, support)).toBe(26);
    expect(getNvmrcLine(SCHEDULE, date, support, [22])).toBe(26);
  });

  it('expects the highest supported LTS line if the Active LTS line is dropped', () => {
    expect(getNvmrcLine(SCHEDULE, date, support, [22, 26])).toBe(24);
    expect(getNvmrcLine(SCHEDULE, date, support, [24, 26])).toBe(22);
  });

  it('does not expect a line that has no LTS status yet', () => {
    const current = new Date('2027-05-01');

    expect(getNvmrcLine(SCHEDULE, current, { maintained: [24, 26, 28], activeLts: 26 }, [24, 26])).toBeUndefined();
  });

  it('expects no line without an Active LTS line', () => {
    expect(getNvmrcLine(SCHEDULE, date, { maintained: [22, 24, 26], activeLts: undefined })).toBeUndefined();
    expect(getNvmrcLine(SCHEDULE, date, { maintained: [22, 24, 26], activeLts: undefined }, [26])).toBeUndefined();
  });
});
