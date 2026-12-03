import { describe, expect, it } from 'vitest';

import { validateArgs } from './args-schema.js';

describe('validateArgs()', () => {
  it('applies the defaults', () => {
    expect(validateArgs({ _: ['check', '@scope/name/v1.2.3'] })).toEqual({
      command: 'check',
      tag: '@scope/name/v1.2.3',
      repo: undefined,
      tagFormat: '{name}/v{version}',
      registry: undefined,
    });
  });

  it('takes the options', () => {
    expect(
      validateArgs({
        _: ['publish', 'name@1.2.3'],
        repo: 'owner/name',
        'tag-format': '{name}@{version}',
        registry: 'https://registry.example.com/',
      }),
    ).toEqual({
      command: 'publish',
      tag: 'name@1.2.3',
      repo: 'owner/name',
      tagFormat: '{name}@{version}',
      registry: 'https://registry.example.com/',
    });
  });

  it.each([[[]], [['check']], [['verify', 'v1.2.3']], [['check', '']], [['check', 'v1.2.3', 'extra']]])(
    'rejects the positional arguments %j',
    positional => {
      expect(() => validateArgs({ _: positional })).toThrow();
    },
  );

  it('rejects an empty repository', () => {
    expect(() => validateArgs({ _: ['check', 'v1.2.3'], repo: '' })).toThrow();
  });
});
