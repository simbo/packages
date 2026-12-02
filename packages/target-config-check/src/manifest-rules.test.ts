import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { checkBrowserslist, checkSideEffects } from './manifest-rules.js';

const MUST_EXTEND = '`browserslist` must be an array that starts with `extends @simbo/browserslist-config`';

describe('checkBrowserslist()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  const messages = async (manifest: Record<string, unknown>, files: Record<string, string> = {}): Promise<string[]> => {
    await fixture.write(files);
    return (await checkBrowserslist(manifest, fixture.root)).map(({ file, message }) => `${file}: ${message}`);
  };

  it('accepts the shared configuration with additional queries', async () => {
    await expect(messages({ browserslist: ['extends @simbo/browserslist-config', 'not dead'] })).resolves.toEqual([]);
  });

  it('accepts a sub-path that the shared configuration exports', async () => {
    await expect(messages({ browserslist: ['extends @simbo/browserslist-config/legacy'] })).resolves.toEqual([]);
  });

  it('accepts a manifest without browserslist', async () => {
    await expect(messages({})).resolves.toEqual([]);
  });

  it.each([
    ['another configuration', ['defaults']],
    ['a later extends', ['defaults', 'extends @simbo/browserslist-config']],
    ['a sub-path that is not exported', ['extends @simbo/browserslist-config/modern']],
    ['a string', 'extends @simbo/browserslist-config'],
    ['the object form', { production: ['extends @simbo/browserslist-config'] }],
    ['an empty array', []],
  ])('reports %s', async (_, browserslist) => {
    await expect(messages({ browserslist })).resolves.toEqual([`package.json: ${MUST_EXTEND}`]);
  });

  it.each(['.browserslistrc', 'browserslist'])('reports a %s file', async file => {
    await expect(messages({}, { [file]: 'defaults\n' })).resolves.toEqual([
      `${file}: declare \`browserslist\` in package.json instead of ${file}`,
    ]);
  });
});

describe('checkSideEffects()', () => {
  it.each([
    [{ sideEffects: false }, false],
    [{ sideEffects: ['*.css'] }, false],
    [{ sideEffects: ['./dist/cli.js'] }, false],
    [{ private: true }, false],
    [{}, true],
    [{ private: false }, true],
  ] as const)('checks a package with %j', (manifest, reported) => {
    expect(checkSideEffects(manifest)).toHaveLength(reported ? 1 : 0);
  });
});
