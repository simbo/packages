import { describe, expect, it } from 'vitest';

import { escapeRegExp } from './escape-reg-exp.js';

describe('escapeRegExp()', () => {
  it.each(['\\^$.*+?()[]{}|/-', 'a.b*c', '(INJECT)', '[x]{2}', 'no special characters'])(
    'matches %j literally',
    text => {
      const regex = new RegExp(`^${escapeRegExp(text)}$`);

      expect(regex.test(text)).toBe(true);
    },
  );

  it('does not match what the unescaped pattern would match', () => {
    expect(new RegExp(`^${escapeRegExp('a.c')}$`).test('abc')).toBe(false);
  });
});
