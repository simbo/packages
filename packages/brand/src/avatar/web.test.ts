import sharp from 'sharp';

import { encodePng } from '../lib/pixels.ts';

import { exportName } from './build.ts';
import { encodeWeb, sourceHash, staleTargets, WEB_SIZES, webSettings, webTargets, writeManifest } from './web.ts';
import type { WebManifest } from './web.types.ts';

const targets = webTargets(exportName);

describe('webTargets', () => {
  it('lists AVIF and WebP for every size, square and round, each from its own export', () => {
    expect(targets).toHaveLength(WEB_SIZES.length * 2 * 2);
    expect(targets).toContainEqual({
      path: 'web/simbo-avatar-128.avif',
      format: 'avif',
      source: 'simbo-avatar-128.png',
    });
    expect(targets).toContainEqual({
      path: 'web/simbo-avatar-round-1024.webp',
      format: 'webp',
      source: 'simbo-avatar-round-1024.png',
    });
  });
});

describe('staleTargets and writeManifest', () => {
  const hashes = new Map(targets.map(({ source }) => [source, sourceHash(Buffer.from(source))]));
  const manifest = JSON.parse(writeManifest(targets, hashes)) as WebManifest;

  it('writes a manifest in a stable order that ties every version to its source', () => {
    expect(Object.keys(manifest)).toEqual(Object.keys(manifest).toSorted((a, b) => a.localeCompare(b)));
    expect(manifest['web/simbo-avatar-512.webp']).toEqual({
      source: 'source/exports/simbo-avatar-512.png',
      sha256: sourceHash(Buffer.from('simbo-avatar-512.png')),
      settings: webSettings('webp'),
    });
  });

  it('makes versions again when their encoder settings changed', () => {
    const older: WebManifest = { ...manifest };
    const entry = older['web/simbo-avatar-128.avif'];
    if (entry) older['web/simbo-avatar-128.avif'] = { ...entry, settings: 'quality=1' };
    expect(staleTargets(targets, older, hashes, () => true).map(({ path }) => path)).toEqual([
      'web/simbo-avatar-128.avif',
    ]);
  });

  it('keeps up-to-date versions and makes missing or outdated ones again', () => {
    expect(staleTargets(targets, manifest, hashes, () => true)).toEqual([]);
    expect(staleTargets(targets, {}, hashes, () => true)).toHaveLength(targets.length);
    const changed = new Map(hashes);
    changed.set('simbo-avatar-256.png', 'other');
    expect(staleTargets(targets, manifest, changed, () => true).map(({ path }) => path)).toEqual([
      'web/simbo-avatar-256.avif',
      'web/simbo-avatar-256.webp',
    ]);
    expect(
      staleTargets(targets, manifest, hashes, path => path !== 'web/simbo-avatar-128.avif').map(({ path }) => path),
    ).toEqual(['web/simbo-avatar-128.avif']);
  });
});

describe('encodeWeb', () => {
  it('encodes AVIF and WebP at the size of the export, with transparency', async () => {
    const png = await encodePng({ width: 8, height: 8, pixels: Buffer.alloc(8 * 8 * 4, 128) }, { alpha: true });
    for (const format of ['avif', 'webp'] as const) {
      const image = await encodeWeb(png, format);
      const metadata = await sharp(image).metadata();
      expect(metadata).toMatchObject({ width: 8, height: 8, hasAlpha: true });
      expect(metadata.format).toBe(format === 'avif' ? 'heif' : 'webp');
    }
  });
});
