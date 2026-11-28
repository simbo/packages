import { readFile } from 'node:fs/promises';

import { color, px, readTokens, rgb, TOKENS } from './tokens.ts';

const FILES = [
  'docs/artwork.md',
  'docs/avatar.md',
  'docs/color.md',
  'docs/graphics.md',
  'docs/tokens.md',
  'kit/README.md',
];
const TEXTS = new Map(
  await Promise.all(
    FILES.map(async path => [path, await readFile(new URL(`../../${path}`, import.meta.url), 'utf8')] as const),
  ),
);

/**
 * Returns a file of the workspace, read before.
 *
 * @param path - The path relative to the root.
 * @returns The text.
 */
function read(path: string): string {
  const text = TEXTS.get(path);
  if (text === undefined) throw new Error(`${path}: not read`);
  return text;
}

const c44 = { colorSpace: 'srgb', components: [0.8, 0.2667, 0.2667], hex: '#CC4444' };

describe('readTokens', () => {
  it('reads color and dimension tokens by their path, with the type inherited from the group', () => {
    const tokens = readTokens({
      $description: 'Tokens',
      color: { $type: 'color', brand: { c44: { $value: c44, $description: 'C44' } } },
      size: { artwork: { $type: 'dimension', symbol: { $value: { value: 16, unit: 'px' }, $description: 'Symbol' } } },
    });
    expect([...tokens.keys()]).toEqual(['color.brand.c44', 'size.artwork.symbol']);
    expect(tokens.get('color.brand.c44')).toEqual({
      type: 'color',
      components: [0.8, 0.2667, 0.2667],
      hex: '#CC4444',
      description: 'C44',
    });
    expect(tokens.get('size.artwork.symbol')).toEqual({ type: 'dimension', px: 16, description: 'Symbol' });
  });

  it.each([
    ['a token without a type', { c44: { $value: c44, $description: 'C44' } }, /type must be color or dimension/],
    ['a token without a description', { $type: 'color', c44: { $value: c44 } }, /needs a description/],
    [
      'a token with an unknown key',
      { $type: 'color', c44: { $value: c44, $description: 'C44', $extensions: {} } },
      /unknown keys \$extensions/,
    ],
    ['a group with an unknown key', { $type: 'color', $deprecated: true }, /unknown key \$deprecated/],
    ['a name that is not kebab-case', { $type: 'color', C44: { $value: c44, $description: 'C44' } }, /kebab-case/],
    ['an alias', { $type: 'color', c44: { $value: '{color.red}', $description: 'C44' } }, /exactly colorSpace/],
    [
      'another color space',
      { $type: 'color', c44: { $value: { ...c44, colorSpace: 'display-p3' }, $description: 'C44' } },
      /must be srgb/,
    ],
    [
      'a hex value in lower case',
      { $type: 'color', c44: { $value: { ...c44, hex: '#cc4444' }, $description: 'C44' } },
      /uppercase/,
    ],
    [
      'components that do not match the hex value',
      { $type: 'color', c44: { $value: { ...c44, components: [0.8, 0.2, 0.2] }, $description: 'C44' } },
      /give #CC3333, not #CC4444/,
    ],
    [
      'components out of range',
      { $type: 'color', c44: { $value: { ...c44, components: [2, 0, 0] }, $description: 'C44' } },
      /three components/,
    ],
    [
      'a unit other than px',
      { $type: 'dimension', symbol: { $value: { value: 1, unit: 'rem' }, $description: 'Symbol' } },
      /unit must be px/,
    ],
    [
      'a size that is not a positive whole number',
      { $type: 'dimension', symbol: { $value: { value: 0.5, unit: 'px' }, $description: 'Symbol' } },
      /positive whole number/,
    ],
    ['a value that is no group', { color: 'red' }, /color: expected a group or a token/],
  ])('rejects %s', (_, json, error) => {
    expect(() => readTokens(json)).toThrow(error);
  });
});

describe('the tokens of the brand', () => {
  it('hold the brand color, the colors of the artwork, and the minimum sizes', () => {
    expect([...TOKENS.keys()]).toEqual([
      'color.brand.c44',
      'color.artwork.ink',
      'color.artwork.light',
      'color.artwork.white',
      'size.minimum.symbol',
      'size.minimum.lockup',
      'size.minimum.branded-title',
      'size.minimum.avatar',
    ]);
    expect(rgb('color.brand.c44')).toEqual([0xcc, 0x44, 0x44]);
    expect(() => color('size.minimum.avatar')).toThrow(/not a color token/);
    expect(() => px('color.brand.c44')).toThrow(/not a dimension token/);
  });

  it('match the colors in the guides', () => {
    const colors = read('docs/color.md');
    const artwork = read('docs/artwork.md');
    expect(colors).toContain(`| C44  | \`${color('color.brand.c44').hex}\``);
    expect(colors.replaceAll(/\s+/g, ' ')).toContain(
      `ink \`${color('color.artwork.ink').hex}\`, light \`${color('color.artwork.light').hex}\`, and white \`${color('color.artwork.white').hex}\``,
    );
    for (const [name, path] of [
      ['Ink', 'color.artwork.ink'],
      ['Light', 'color.artwork.light'],
      ['White', 'color.artwork.white'],
      ['C44', 'color.brand.c44'],
    ] as const) {
      expect(artwork).toMatch(new RegExp(`^\\| ${name} +\\| \`${color(path).hex}\``, 'm'));
    }
  });

  it('match the minimum sizes in the guides', () => {
    const artwork = read('docs/artwork.md');
    for (const [name, path] of [
      ['Symbol', 'size.minimum.symbol'],
      ['Lockup', 'size.minimum.lockup'],
    ] as const) {
      expect(artwork).toMatch(new RegExp(String.raw`^\| ${name} +\| ${px(path)}px,`, 'm'));
    }
    expect(read('docs/avatar.md')).toContain(`stays legible down to ${px('size.minimum.avatar')}px`);
    expect(read('docs/graphics.md')).toContain(
      `minimum height is ${px('size.minimum.branded-title')}px, from the ascender`,
    );
  });

  it('match the short rules of the release', () => {
    const readme = read('kit/README.md').replaceAll(/\s+/g, ' ');
    expect(readme).toContain(
      `Ink \`${color('color.artwork.ink').hex}\` on light grounds, light \`${color('color.artwork.light').hex}\` on dark grounds, white \`${color('color.artwork.white').hex}\` on C44 \`${color('color.brand.c44').hex}\``,
    );
    expect(readme).toContain(
      `symbol ${px('size.minimum.symbol')}px, lockup ${px('size.minimum.lockup')}px, avatar ${px('size.minimum.avatar')}px. A branded title keeps ${px('size.minimum.branded-title')}px from the ascender`,
    );
  });

  it('are all listed in the guide of the tokens', () => {
    const guide = read('docs/tokens.md');
    for (const [path, token] of TOKENS) {
      const value = token.type === 'color' ? `\`${token.hex}\`` : `${token.px}px`;
      expect(guide).toMatch(new RegExp(String.raw`^\| \`${path}\` +\| ${value} +\|`, 'm'));
    }
  });
});
