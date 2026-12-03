import { describe, expect, it } from 'vitest';

import { groupFindings } from './group-findings.js';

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
