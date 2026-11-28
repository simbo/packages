import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import browserslist from 'browserslist';
import { describe, expect, it } from 'vitest';

const configPath = resolve(import.meta.dirname, '../browserslist-config.json');

describe('browserslist-config', () => {
  it('resolves to a non-empty list of browsers', async () => {
    const queries = JSON.parse(await readFile(configPath, 'utf8')) as string[];

    expect(browserslist(queries).length).toBeGreaterThan(0);
  });

  it('can be extended and narrowed by a project', () => {
    const extended = browserslist(undefined, { path: resolve(import.meta.dirname, 'fixtures/extended') });
    const shared = browserslist('baseline widely available with downstream');

    expect(extended.length).toBeGreaterThan(0);
    expect(extended.every(browser => shared.includes(browser))).toBe(true);
    expect(shared.some(browser => browser.startsWith('safari '))).toBe(true);
    expect(extended.some(browser => browser.startsWith('safari '))).toBe(false);
  });
});
