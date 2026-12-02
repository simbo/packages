import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { readFirst, readManifest, readOptional, resolveFrom } from './files.js';
import { TargetConfigFileError } from './target-config-file-error.js';

describe('files', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('reads optional and first files', async () => {
    await fixture.write({ 'b.txt': 'b', 'c.txt': 'c' });
    await expect(readOptional(join(fixture.root, 'a.txt'))).resolves.toBeUndefined();
    await expect(readFirst(fixture.root, ['a.txt', 'b.txt', 'c.txt'])).resolves.toEqual({ file: 'b.txt', text: 'b' });
    await expect(readFirst(fixture.root, ['a.txt'])).resolves.toBeUndefined();
  });

  it('rethrows errors other than a missing file', async () => {
    await expect(readOptional(fixture.root)).rejects.toThrow();
  });

  it.each([
    ['a missing manifest', undefined, 'The package has no package.json'],
    ['invalid JSON', '{', 'Failed to parse'],
    ['a JSON array', '[]', 'The manifest is not a JSON object'],
  ])('throws for %s', async (_, content, message) => {
    if (content !== undefined) await fixture.write({ 'package.json': content });
    const error = readManifest(fixture.root);
    await expect(error).rejects.toThrow(TargetConfigFileError);
    await expect(error).rejects.toThrow(message);
    await expect(error).rejects.toHaveProperty('path', join(fixture.root, 'package.json'));
  });

  it('resolves installed modules through their exports', async () => {
    await fixture.write({ 'package.json': {} });
    await expect(resolveFrom(fixture.root, '@simbo/tsconfig/vue')).resolves.toBe(
      join(fixture.root, 'node_modules/@simbo/tsconfig/configs/tsconfig.vue.json'),
    );
    await expect(resolveFrom(fixture.root, '@simbo/tsconfig/react')).resolves.toBeUndefined();
  });
});
