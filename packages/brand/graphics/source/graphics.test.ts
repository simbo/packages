import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import sharp from 'sharp';

import { COLORS, LOCKUP_SCALE, LOCKUP_SPACE } from '../../artwork/source/artwork.ts';
import { SYMBOL_EXTENTS } from '../../artwork/source/symbol.ts';

import {
  AVATAR_SIZE,
  buildGraphics,
  GRAPHICS_DIRECTORY,
  luminance,
  MAX_UPLOAD_BYTES,
  stampLockup,
  TITLE_SYMBOL,
  TITLE_SYMBOL_GAP,
  titleSymbol,
} from './build.ts';
import {
  ADDRESS_CAP_HEIGHTS,
  BRANDED_PROJECTS,
  brandedTitle,
  breakLines,
  breakName,
  CORNER_LOCKUP,
  DESCRIPTION_CAP_HEIGHTS,
  GENERIC_PROJECTS,
  INDEPENDENT_PROJECTS,
  PREVIEW,
  PREVIEW_TOP,
  renderGraphics,
  renderLockupOverlay,
  renderPreview,
  withoutEmojis,
} from './graphics.ts';
import { primerColors } from './primer.ts';
import { ascender, setText } from './text.ts';

const project = BRANDED_PROJECTS['simbo-packages'];

describe('brandedTitle', () => {
  it('sets the symbol from the baseline to the ascender, one lockup space before the name', () => {
    const lockup = brandedTitle('Simbo’s Actions', 100, 0, 0);
    const [x, top, width] = lockup.viewBox;
    const height = ascender('Semibold', 100);
    expect(x).toBe(0);
    expect(top).toBeCloseTo(-height, 9);
    const symbolWidth = (2 * SYMBOL_EXTENTS[0] * height) / (2 * SYMBOL_EXTENTS[1]);
    const space = (LOCKUP_SPACE * height) / (2 * SYMBOL_EXTENTS[1] * LOCKUP_SCALE);
    expect(space / height).toBeCloseTo(52.5 / 148, 9);
    expect(lockup.textX).toBeCloseTo(symbolWidth + space, 9);
    expect(lockup.name).toBe(setText('Simbo’s Actions', 'Semibold', 100, symbolWidth + space).path);
    expect(width).toBeGreaterThan(symbolWidth + space);
  });

  it('reaches below the baseline only for overshoots and descenders', () => {
    const height = ascender('Semibold', 100);
    expect(brandedTitle('Simbo’s Actions', 100).viewBox[3]).toBeGreaterThan(height);
    expect(brandedTitle('Simbo’s Actions', 100).viewBox[3]).toBeLessThan(height + 2);
    expect(brandedTitle('Simbo’s Packages', 100).viewBox[3]).toBeGreaterThan(height + 20);
  });
});

describe('breakLines', () => {
  it('breaks at spaces and keeps a short description on one line', () => {
    expect(breakLines('A monorepo for my npm packages.', 900)).toEqual(['A monorepo for my npm packages.']);
    expect(breakLines('one two three', setText('one two', 'Regular', 26).width)).toEqual(['one two', 'three']);
  });

  it('fails on more than two lines or a word wider than a line', () => {
    expect(() => breakLines('one two three', 1)).toThrow(/more than 2 lines/);
    expect(() => breakLines('one two three four five six', setText('one two', 'Regular', 26).width)).toThrow(
      /more than 2 lines/,
    );
  });
});

describe('renderPreview', () => {
  it('draws a branded preview in white on C44, led by the branded title', () => {
    const svg = renderPreview(project, { position: 'branded' });
    expect(svg).toContain(`fill="${COLORS.c44}"`);
    // Symbol, name, one line of description, and the address.
    expect(svg.match(new RegExp(`fill="${COLORS.white}"`, 'g'))).toHaveLength(4);
  });

  it('draws a generic preview in the colors of Primer, with the lockup in the tone of the theme', () => {
    for (const theme of ['light', 'dark'] as const) {
      const colors = primerColors(theme);
      const svg = renderPreview(project, { position: 'generic', theme });
      expect(svg).not.toContain(COLORS.c44);
      for (const value of Object.values(colors)) expect(svg).toContain(`fill="${value}"`);
      expect(svg).toContain(`fill="${theme === 'light' ? COLORS.ink : COLORS.light}" fill-rule="evenodd"`);
    }
    expect(renderPreview(project, { position: 'generic' })).toBe(
      renderPreview(project, { position: 'generic', theme: 'light', lockup: CORNER_LOCKUP }),
    );
  });

  it('steps a long name down, then breaks it onto two lines, and fails when that does not fit', () => {
    const svg = (name: string): string => renderPreview({ ...project, name }, { position: 'generic' });
    expect(svg('find-git-repository-root')).not.toBe(svg('find'));
    expect(svg('webpack-extraneous-file-cleanup-plugin').match(/fill="#1F2328"/g)).toHaveLength(2);
    expect(() => svg('x'.repeat(80))).toThrow(/too long/);
  });

  it('steps a long address down and fails when it still does not fit', () => {
    const address = `github.com/simbo/${'x'.repeat(42)}`;
    expect(() => renderPreview({ ...project, address }, { position: 'generic' })).not.toThrow();
    expect(() =>
      renderPreview({ ...project, address: `${address}${'x'.repeat(20)}` }, { position: 'branded' }),
    ).toThrow(/too long/);
  });

  it('keeps the text within the vertical margins and fails when it does not fit', () => {
    expect(() => renderPreview(project, { position: 'generic', lockup: { height: 200, inset: 80, free: 2 } })).toThrow(
      /does not fit/,
    );
  });
});

describe('breakLines, evenly', () => {
  it('breaks two lines where they are most even', () => {
    const width = setText('one two three four five', 'Regular', 26).width - 1;
    expect(breakLines('one two three four five six', width)).toEqual(['one two three', 'four five six']);
  });
});

describe('vertical position', () => {
  const long =
    'Applies the settings of a repository from a file: branch protection, rulesets, environments, and the merge options.';
  const symbolTop = (svg: string): number => {
    const path = /fill-rule="evenodd" d="([^"]+)"/.exec(svg)?.[1] ?? '';
    return Math.min(...[...path.matchAll(/[\d.]+,([\d.]+)/g)].map(match => Number(match[1])));
  };

  it('centers a short branded block and keeps a high one 120px from the top', () => {
    expect(symbolTop(renderPreview(project, { position: 'branded' }))).toBeGreaterThan(PREVIEW_TOP + 20);
    const high = { name: 'Simbo’s TypeScript Configurations', description: long, address: project.address };
    const top = symbolTop(renderPreview(high, { position: 'branded' }));
    expect(top).toBeGreaterThanOrEqual(PREVIEW_TOP - 1);
    expect(top).toBeLessThan(PREVIEW_TOP + 5);
  });
});

describe('description steps', () => {
  const long =
    'Applies the settings of a repository from a file: branch protection, rulesets, environments, and the merge options.';
  const extreme = {
    name: 'webpack-extraneous-file-cleanup-plugin',
    description: long,
    address: 'github.com/simbo/webpack-extraneous-file-cleanup-plugin',
  };

  it('steps a description down when the block is too high, so two lines of name and description fit', () => {
    expect(() => renderPreview(extreme, { position: 'generic' })).not.toThrow();
    expect(() => renderPreview({ ...extreme, description: `${long} ${long}` }, { position: 'generic' })).toThrow(
      /does not fit/,
    );
  });

  it('keeps the address smaller than the description', () => {
    expect(Math.max(...ADDRESS_CAP_HEIGHTS)).toBeLessThan(Math.min(...DESCRIPTION_CAP_HEIGHTS));
  });
});

describe('withoutEmojis', () => {
  it('leaves out emojis, their modifiers, and joiners, and keeps single spaces', () => {
    expect(withoutEmojis('📦 A monorepo for my npm packages.')).toBe('A monorepo for my npm packages.');
    expect(withoutEmojis('Ships 👩🏽‍💻 code ✔️ fast')).toBe('Ships code fast');
    expect(withoutEmojis('Simbo’s Packages')).toBe('Simbo’s Packages');
  });

  it('keeps emojis out of the previews', () => {
    const svg = (description: string): string => renderPreview({ ...project, description }, { position: 'branded' });
    expect(svg('📦 A monorepo for my npm packages.')).toBe(svg('A monorepo for my npm packages.'));
  });
});

describe('breakName', () => {
  it('breaks where the lines are most even, after a space or a hyphen', () => {
    expect(breakName('one two three four', 48, [2000, 2000])).toEqual(['one two', 'three four']);
    expect(breakName('one-two-three-four', 48, [2000, 2000])).toEqual(['one-two-', 'three-four']);
    expect(() => breakName('onetwothree', 48, [2000, 2000])).toThrow(/too long/);
  });
});

describe('renderLockupOverlay', () => {
  it('draws only the lockup in the given tone, on a transparent preview', () => {
    for (const tone of ['ink', 'light', 'white'] as const) {
      const svg = renderLockupOverlay(tone);
      expect(svg).toContain(`viewBox="0 0 ${PREVIEW.width} ${PREVIEW.height}"`);
      expect(svg).not.toContain('<rect');
      expect(svg.match(/<path /g)).toHaveLength(1);
      expect(svg).toContain(`fill="${COLORS[tone]}"`);
    }
  });
});

describe('stampLockup', () => {
  const picture = async (width: number, height: number, gray: number): Promise<Buffer> => {
    const background = { r: gray, g: gray, b: gray };
    return sharp({ create: { width, height, channels: 3, background } })
      .png()
      .toBuffer();
  };

  it('fails on a picture that is not 2:1 or too small, and on too little contrast', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'stamp-'));
    const write = async (name: string, content: Promise<Buffer>): Promise<string> => {
      const path = join(dir, name);
      await writeFile(path, await content);
      return path;
    };
    const wide = await write('wide.png', picture(1300, 600, 0));
    await expect(stampLockup(wide, 'light')).rejects.toThrow(/not 2:1/);
    const small = await write('small.png', picture(640, 320, 0));
    await expect(stampLockup(small, 'light')).rejects.toThrow(/not 2:1/);
    const gray = await write('gray.png', picture(1280, 640, 170));
    await expect(stampLockup(gray, 'light')).rejects.toThrow(/below 3:1/);
    const dark = await write('dark.png', picture(2560, 1280, 20));
    const { width, height } = await sharp(await stampLockup(dark, 'light')).metadata();
    expect([width, height]).toEqual([PREVIEW.width, PREVIEW.height]);
    await rm(dir, { recursive: true, force: true });
  });
});

describe('luminance', () => {
  it('follows WCAG: black 0, white 1', () => {
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 9);
  });
});

describe('titleSymbol', () => {
  it('widens the symbol to the right by its gap and keeps its drawing', async () => {
    const source = await readFile(TITLE_SYMBOL, 'utf8');
    const box = (svg: string): number[] => (/viewBox="([^"]+)"/.exec(svg)?.[1] ?? '').split(' ').map(Number);
    const [x, y, width = 0, height = 0] = box(source);
    const wide = box(titleSymbol(source));
    expect(wide.slice(0, 2)).toEqual([x, y]);
    expect(wide[2]).toBeCloseTo(width + height * TITLE_SYMBOL_GAP, 1);
    expect(wide[3]).toBe(height);
    expect(titleSymbol(source).replace(/viewBox="[^"]+"/, '')).toBe(source.replace(/viewBox="[^"]+"/, ''));
  });
});

describe('buildGraphics', () => {
  it('reproduces every file in graphics/', async () => {
    const files = await buildGraphics();
    const previews = Object.keys(BRANDED_PROJECTS).length + Object.keys(GENERIC_PROJECTS).length;
    const pictures = Object.keys(INDEPENDENT_PROJECTS).length;
    expect(Object.keys(files)).toHaveLength(2 * previews + pictures + 1 + 2 + 1);
    const same = await Promise.all(
      Object.entries(files).map(
        async ([path, content]) =>
          [path, (await readFile(join(GRAPHICS_DIRECTORY, path))).equals(Buffer.from(content))] as const,
      ),
    );
    for (const [path, equal] of same) expect(equal, path).toBe(true);
    const found = (await readdir(GRAPHICS_DIRECTORY, { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
      .map(entry => relative(GRAPHICS_DIRECTORY, join(entry.parentPath, entry.name)))
      .filter(path => !path.startsWith('source/'));
    expect(new Set(found), 'files that no build makes').toEqual(new Set(Object.keys(files)));
  });

  it('draws filled paths without strokes, masks, transforms, IDs, or text', () => {
    // The showcase is a figure: its guides are strokes, and it follows the color scheme.
    for (const [path, svg] of Object.entries(renderGraphics())) {
      if (path === 'readme/showcase.svg') continue;
      expect(svg, path).not.toMatch(/stroke|mask|transform|\sid=|<text|<style/);
    }
  });

  it('makes every preview and the avatar in the size GitHub takes, below its limit', async () => {
    const files = await buildGraphics();
    for (const [path, content] of Object.entries(files)) {
      expect(content.length, path).toBeLessThan(MAX_UPLOAD_BYTES);
      if (!/\.(png|jpg)$/.test(path)) continue;
      const { width, height } = await sharp(Buffer.from(content)).metadata();
      const size = path === 'organization-avatar.png' ? [AVATAR_SIZE, AVATAR_SIZE] : [PREVIEW.width, PREVIEW.height];
      expect([width, height], path).toEqual(size);
    }
  });
});
