import { describe, expect, it } from 'vitest';

import { SCHEDULE } from '../tests/fixture.js';

import { checkEngines, checkNvmrc, checkTypesNode } from './node-checks.js';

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
    expect(checkNvmrc('.nvmrc', '26.13.1\n', support)).toEqual([]);
    expect(checkNvmrc('.nvmrc', 'v26', support)).toEqual([]);
  });

  it('reports another line', () => {
    expect(checkNvmrc('.nvmrc', '24.15.0\n', support)).toEqual([
      {
        check: 'nvmrc',
        subject: '.nvmrc',
        change: 'update',
        message: '.nvmrc 24.15.0 is not the Active LTS Node.js 26',
      },
    ]);
  });

  it('ignores aliases', () => {
    expect(checkNvmrc('.nvmrc', 'lts/*', support)).toEqual([]);
  });

  it('ignores the file while there is no Active LTS line', () => {
    expect(checkNvmrc('.nvmrc', '24.15.0', { maintained: [24, 26], activeLts: undefined })).toEqual([]);
  });
});
