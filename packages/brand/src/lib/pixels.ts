import sharp from 'sharp';

import type { Pixels } from './pixels.types.ts';

/**
 * Decodes an image into RGBA pixels, four bytes each, with an opaque alpha
 * channel for images without one.
 *
 * @param image - The image file, such as a PNG.
 * @returns The width, the height, and the pixels.
 */
export async function decodeRgba(image: Uint8Array): Promise<Pixels> {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, pixels: data };
}

/**
 * Encodes RGBA pixels as an 8-bit PNG.
 *
 * @param image - The width, the height, and the pixels, four bytes each.
 * @param options - Options.
 * @param options.alpha - Whether to keep the alpha channel; without it, the PNG is RGB.
 * @returns The PNG file.
 */
export async function encodePng(image: Pixels, { alpha = false } = {}): Promise<Buffer> {
  const { width, height, pixels } = image;
  const raw = sharp(pixels, { raw: { width, height, channels: 4 } });
  return (alpha ? raw : raw.removeAlpha()).png({ compressionLevel: 9 }).toBuffer();
}

/**
 * Converts a PNG with an alpha channel to an RGB PNG without other chunks.
 *
 * @param png - The PNG file.
 * @returns The RGB PNG.
 */
export async function toRgb(png: Uint8Array): Promise<Buffer> {
  return sharp(png).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
}
