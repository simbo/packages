import { PNG_COLOR_TYPE, readHeader } from '@simbo/png-utils';
import sharp from 'sharp';

import { decodeRgba, encodePng, toRgb } from './pixels.ts';

describe('decodeRgba and encodePng', () => {
  const pixels = Buffer.from([1, 2, 3, 128, 4, 5, 6, 255]);

  it('round-trips pixels with alpha', async () => {
    const png = await encodePng({ width: 2, height: 1, pixels }, { alpha: true });
    expect(readHeader(png)).toMatchObject({
      width: 2,
      height: 1,
      bitDepth: 8,
      colorType: PNG_COLOR_TYPE.trueColorAlpha,
    });
    expect((await decodeRgba(png)).pixels.equals(pixels)).toBe(true);
  });

  it('drops the alpha channel by default and decodes RGB as opaque', async () => {
    const png = await encodePng({ width: 2, height: 1, pixels });
    expect(readHeader(png).colorType).toBe(PNG_COLOR_TYPE.trueColor);
    expect([...(await decodeRgba(png)).pixels]).toEqual([1, 2, 3, 255, 4, 5, 6, 255]);
  });
});

describe('toRgb', () => {
  it('drops the alpha channel, keeps the colors, and writes no metadata', async () => {
    const rgba = await sharp(Buffer.from([0, 1, 2, 255, 4, 5, 6, 128]), { raw: { width: 2, height: 1, channels: 4 } })
      .withMetadata()
      .png()
      .toBuffer();
    const rgb = await toRgb(rgba);
    expect(readHeader(rgb)).toMatchObject({ width: 2, height: 1, colorType: PNG_COLOR_TYPE.trueColor });
    expect([...(await decodeRgba(rgb)).pixels]).toEqual([0, 1, 2, 255, 4, 5, 6, 255]);
    expect((await sharp(rgb).metadata()).hasProfile).toBe(false);
  });
});
