import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

import { buildArtworks, COLORS, LOCKUP_SCALE, LOCKUP_SPACE, renderArtwork } from './artwork.ts';
import { ARTWORK_DIRECTORY, buildArtworkFiles, WORDMARK_SOURCE } from './build.ts';
import { buildIcons, readBitmaps } from './icons.ts';
import { GAP, SYMBOL_EXTENTS } from './symbol.ts';
import { wordmarkCommands } from './wordmark.ts';

const word = wordmarkCommands(await readFile(WORDMARK_SOURCE, 'utf8'));
const artworks = buildArtworks(word);
const files = await buildArtworkFiles();

describe('artworks', () => {
  it('sets the symbol in the lockup with its corners on the ascender and the baseline', () => {
    expect(2 * SYMBOL_EXTENTS[1] * LOCKUP_SCALE).toBeCloseTo(148, 12);
    expect(GAP * LOCKUP_SCALE).toBeCloseTo(20.455, 3);
    const [left, top, width, height] = artworks.lockup.viewBox;
    expect(top).toBe(52);
    expect(height).toBe(150);
    expect(left + 2 * SYMBOL_EXTENTS[0] * LOCKUP_SCALE + LOCKUP_SPACE).toBeCloseTo(20, 12);
    expect(left + width).toBeCloseTo(573.24, 12);
  });

  it('renders documentation files that follow the color scheme and colorways with a fixed fill', () => {
    expect(renderArtwork(artworks.symbol)).toContain('prefers-color-scheme:dark');
    expect(renderArtwork(artworks.symbol, COLORS.c44)).toContain('fill="#CC4444"');
    expect(renderArtwork(artworks.symbol, COLORS.c44)).not.toContain('<style>');
  });
});

describe('buildArtworkFiles', () => {
  it('reproduces every file in artwork/', async () => {
    expect(Object.keys(files)).toHaveLength(2 + 8 + 4 + 13);
    const committed = await Promise.all(
      Object.entries(files).map(async ([path, content]) => [
        path,
        content,
        await readFile(join(ARTWORK_DIRECTORY, path), 'utf8'),
      ]),
    );
    for (const [path, content, found] of committed) expect(found, path).toBe(content);
  });

  it('leaves no file in artwork/ that no build makes', async () => {
    const icons = await buildIcons(await readBitmaps());
    const made = [...Object.keys(files), ...Object.keys(icons)];
    const found = (await readdir(ARTWORK_DIRECTORY, { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
      .map(entry => relative(ARTWORK_DIRECTORY, join(entry.parentPath, entry.name)))
      .filter(path => !/^(source|exploration)\//.test(path));
    expect(new Set(found)).toEqual(new Set(made));
  });

  it('makes no file of the wordmark alone', () => {
    expect(Object.keys(files).filter(path => !path.startsWith('figures/'))).not.toContainEqual(
      expect.stringMatching(/wordmark|stacked/),
    );
  });

  it('draws artwork and icons as filled paths without strokes, masks, transforms, or IDs', () => {
    for (const [path, content] of Object.entries(files)) {
      if (path.startsWith('figures/')) continue;
      expect(content, path).not.toMatch(/stroke|mask|transform|\sid=/);
    }
  });
});
