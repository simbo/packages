import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseOption } from './parse-option.js';

const OPTIONS = ['error', 'warn', 'ignore'] as const;

describe('parseOption', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(OPTIONS)('returns the option %j', option => {
    vi.stubEnv('INPUT_IF-NO-CHANGES', option);
    expect(parseOption('if-no-changes', OPTIONS, 'error')).toBe(option);
  });

  it.each([
    ['Error', 'error'],
    ['WARN', 'warn'],
    ['iGnOrE', 'ignore'],
  ])('returns the option as listed for %j', (value, option) => {
    vi.stubEnv('INPUT_IF-NO-CHANGES', value);
    expect(parseOption('if-no-changes', OPTIONS, 'error')).toBe(option);
  });

  it('ignores surrounding whitespace', () => {
    vi.stubEnv('INPUT_IF-NO-CHANGES', ' warn ');
    expect(parseOption('if-no-changes', OPTIONS, 'error')).toBe('warn');
  });

  it('returns the default if the input is empty', () => {
    vi.stubEnv('INPUT_IF-NO-CHANGES', '');
    expect(parseOption('if-no-changes', OPTIONS, 'ignore')).toBe('ignore');
  });

  it('returns the default if the input is not set', () => {
    vi.stubEnv('INPUT_IF-NO-CHANGES', undefined);
    expect(parseOption('if-no-changes', OPTIONS, 'warn')).toBe('warn');
  });

  it.each(['skip', 'warning', 'warn-only'])('rejects %j and lists the options', value => {
    vi.stubEnv('INPUT_IF-NO-CHANGES', value);
    expect(() => parseOption('if-no-changes', OPTIONS, 'error')).toThrow(
      `Invalid input "if-no-changes": "${value}" (expected one of: error, warn, ignore; case-insensitive).`,
    );
  });

  describe('with options that differ only in case', () => {
    const CASED_OPTIONS = ['Pascal', 'pascal', 'other'] as const;

    it.each(['Pascal', 'pascal'])('returns the exact match for %j', value => {
      vi.stubEnv('INPUT_CASE', value);
      expect(parseOption('case', CASED_OPTIONS, 'other')).toBe(value);
    });

    it('returns a unique match in a different case', () => {
      vi.stubEnv('INPUT_CASE', 'OTHER');
      expect(parseOption('case', CASED_OPTIONS, 'Pascal')).toBe('other');
    });

    it('rejects a value that matches several options only in a different case', () => {
      vi.stubEnv('INPUT_CASE', 'PASCAL');
      expect(() => parseOption('case', CASED_OPTIONS, 'other')).toThrow(
        'Invalid input "case": "PASCAL" (matches more than one of: Pascal, pascal).',
      );
    });
  });
});
