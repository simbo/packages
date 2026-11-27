import { readFile } from 'node:fs/promises';

import sharp from 'sharp';

import { COLORS } from '../../artwork/source/artwork.ts';
import { WORDMARK_SOURCE } from '../../artwork/source/build.ts';
import { round } from '../../artwork/source/geometry.ts';
import { wordmarkCommands } from '../../artwork/source/wordmark.ts';

import { primerColors } from './primer.ts';
import { LETTERS, renderShowcase, ROUND_FORMS } from './showcase.ts';

const source = await readFile(WORDMARK_SOURCE, 'utf8');

describe('renderShowcase', () => {
  const svg = renderShowcase();

  it('draws the lockup in the color of the scheme, guides in C44, and labels in the muted color of Primer', () => {
    expect(svg).toContain('@media (prefers-color-scheme:dark)');
    expect(svg).toContain('fill="currentColor"');
    expect(svg).toMatch(new RegExp(`stroke="${COLORS.c44}"`));
    expect(svg).not.toMatch(new RegExp(`fill="${COLORS.c44}"`));
    expect(svg).toContain(`.label{fill:${primerColors('light')['fgColor-muted']}}`);
    expect(svg).toContain(`.label{fill:${primerColors('dark')['fgColor-muted']}}`);
    expect(svg).toMatch(/<path class="label" d="M/);
    expect(svg).not.toMatch(/<text|transform|\sid=/);
  });

  it('measures the letters where the wordmark has them', async () => {
    const word = (
      await readFile(new URL('../../artwork/figures/misuse-wordmark-alone.svg', import.meta.url), 'utf8')
    ).replace(/<style>.*<\/style>/, '');
    expect(wordmarkCommands(source).length).toBeGreaterThan(0);
    const { data, info } = await sharp(Buffer.from(word), { density: 720 })
      .resize({ width: 5532 })
      .flatten({ background: '#ffffff' })
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const inked = (x: number): boolean => {
      for (let y = 0; y < info.height; y++) if (data[y * info.width + x] < 128) return true;
      return false;
    };
    const column = (x: number): number => Math.round((x - 20) * 10);
    for (const [letter, start, end] of LETTERS) {
      if (letter === 'i') continue;
      expect(inked(column(start) + 2), `${letter} starts`).toBe(true);
      if (letter !== 's') expect(inked(column(start) - 3), `${letter} starts`).toBe(false);
      expect(inked(column(end) - 2), `${letter} ends`).toBe(true);
    }
  });

  it('takes the round forms from the wordmark', () => {
    const [firstArch, secondArch, bowl, o] = ROUND_FORMS;
    for (const [cx, cy, r] of [firstArch, secondArch]) {
      expect(source).toContain(`A${r - 20} ${r - 20} 0 0 0 ${round(cx - r + 20)},${cy}`);
    }
    expect(source).toContain(`A${firstArch[2]} ${firstArch[2]} 0 0 1 ${firstArch[0]},${firstArch[1] - firstArch[2]}`);
    expect(source).toContain(`A${secondArch[2]} ${secondArch[2]} 0 0 1 ${round(secondArch[0] + secondArch[2])},`);
    expect(bowl[0] + bowl[2]).toBeCloseTo(LETTERS[3][2], 9);
    expect(o[0] + o[2]).toBeCloseTo(LETTERS[4][2], 9);
    expect(svg.match(/<circle /g)).toHaveLength(2 + ROUND_FORMS.length + 1);
  });

  it('renders as an image', async () => {
    const { width, height } = await sharp(Buffer.from(svg)).metadata();
    expect(width).toBeGreaterThan(height);
  });
});
