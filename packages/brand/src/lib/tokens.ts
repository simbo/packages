import { readFile } from 'node:fs/promises';

/**
 * The design tokens, the single source of the brand's values.
 */
export const TOKENS_FILE = new URL('../../tokens/simbo-brand.tokens.json', import.meta.url);

/**
 * A color token: sRGB components from 0 to 1 and the hex value in uppercase.
 */
export interface ColorToken {
  type: 'color';
  components: readonly [number, number, number];
  hex: string;
  description: string;
}

/**
 * A dimension token in pixels.
 */
export interface DimensionToken {
  type: 'dimension';
  px: number;
  description: string;
}

/**
 * A token of the subset of the DTCG format the brand uses.
 */
export type Token = ColorToken | DimensionToken;

const GROUP_KEYS = new Set(['$type', '$description']);
const TOKEN_KEYS = new Set(['$type', '$value', '$description']);

/**
 * Tells whether a value is a plain object.
 *
 * @param value - The value.
 * @returns Whether it is an object that is not an array.
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Tells whether an object has exactly the given keys.
 *
 * @param value - The object.
 * @param keys - The keys.
 * @returns Whether it has these keys and no others.
 */
function hasKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every(key => key in value);
}

/**
 * Formats a color channel as two hex digits.
 *
 * @param component - The channel from 0 to 1.
 * @returns The digits in uppercase.
 */
function hexDigits(component: number): string {
  return Math.round(component * 255)
    .toString(16)
    .toUpperCase()
    .padStart(2, '0');
}

/**
 * Parses the value of a color token.
 *
 * @param value - The `$value`.
 * @param path - The path of the token, for errors.
 * @returns The components and the hex value.
 */
function parseColor(value: unknown, path: string): Pick<ColorToken, 'components' | 'hex'> {
  if (!isObject(value) || !hasKeys(value, ['colorSpace', 'components', 'hex'])) {
    throw new Error(`${path}: a color needs exactly colorSpace, components, and hex`);
  }
  const { colorSpace, components, hex } = value;
  if (colorSpace !== 'srgb') throw new Error(`${path}: the color space must be srgb`);
  if (
    !Array.isArray(components) ||
    components.length !== 3 ||
    components.some(c => typeof c !== 'number' || c < 0 || c > 1)
  ) {
    throw new Error(`${path}: a color needs three components from 0 to 1`);
  }
  if (typeof hex !== 'string' || !/^#[0-9A-F]{6}$/.test(hex)) {
    throw new Error(`${path}: the hex value must be #RRGGBB in uppercase`);
  }
  const [r, g, b] = components as [number, number, number];
  const expected = `#${hexDigits(r)}${hexDigits(g)}${hexDigits(b)}`;
  if (expected !== hex) throw new Error(`${path}: the components give ${expected}, not ${hex}`);
  return { components: [r, g, b], hex };
}

/**
 * Parses the value of a dimension token.
 *
 * @param value - The `$value`.
 * @param path - The path of the token, for errors.
 * @returns The size in pixels.
 */
function parseDimension(value: unknown, path: string): number {
  if (!isObject(value) || !hasKeys(value, ['value', 'unit'])) {
    throw new Error(`${path}: a dimension needs exactly value and unit`);
  }
  if (value.unit !== 'px') throw new Error(`${path}: the unit must be px`);
  if (typeof value.value !== 'number' || !Number.isSafeInteger(value.value) || value.value <= 0) {
    throw new Error(`${path}: a dimension needs a positive whole number`);
  }
  return value.value;
}

/**
 * Parses a token.
 *
 * @param node - The token with its `$value`.
 * @param type - Its own or inherited `$type`.
 * @param path - The path of the token, for errors.
 * @returns The token.
 */
function parseToken(node: Record<string, unknown>, type: unknown, path: string): Token {
  const unknown = Object.keys(node).filter(key => !TOKEN_KEYS.has(key));
  if (unknown.length > 0) throw new Error(`${path}: unknown keys ${unknown.join(', ')}`);
  const description = node.$description;
  if (typeof description !== 'string' || description === '') {
    throw new Error(`${path}: a token needs a description`);
  }
  if (type === 'color') return { type, ...parseColor(node.$value, path), description };
  if (type === 'dimension') return { type, px: parseDimension(node.$value, path), description };
  throw new Error(`${path}: the type must be color or dimension`);
}

/**
 * Reads tokens in the subset of the DTCG format the brand uses: groups, color tokens in sRGB, and
 * dimension tokens in pixels, each with a description, without aliases or extensions.
 *
 * @param json - The parsed tokens file.
 * @returns The tokens by their dotted path.
 */
export function readTokens(json: unknown): ReadonlyMap<string, Token> {
  const tokens = new Map<string, Token>();
  const walk = (node: unknown, path: string, inherited?: unknown): void => {
    const at = path || '(root)';
    if (!isObject(node)) throw new Error(`${at}: expected a group or a token`);
    const type = node.$type ?? inherited;
    if ('$value' in node) {
      tokens.set(path, parseToken(node, type, at));
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) {
        if (!GROUP_KEYS.has(key)) throw new Error(`${at}: unknown key ${key}`);
      } else if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) {
        walk(child, path ? `${path}.${key}` : key, type);
      } else {
        throw new Error(`${at}: the name ${key} is not kebab-case; rename it`);
      }
    }
  };
  walk(json, '');
  return tokens;
}

/**
 * The tokens of the brand.
 */
export const TOKENS = readTokens(JSON.parse(await readFile(TOKENS_FILE, 'utf8')));

/**
 * Returns a color token.
 *
 * @param path - The dotted path, such as `color.brand.c44`.
 * @returns The token.
 */
export function color(path: string): ColorToken {
  const token = TOKENS.get(path);
  if (token?.type !== 'color') throw new Error(`${path} is not a color token`);
  return token;
}

/**
 * Returns the size of a dimension token.
 *
 * @param path - The dotted path, such as `size.minimum.symbol`.
 * @returns The size in pixels.
 */
export function px(path: string): number {
  const token = TOKENS.get(path);
  if (token?.type !== 'dimension') throw new Error(`${path} is not a dimension token`);
  return token.px;
}

/**
 * Returns the channels of a color token from 0 to 255.
 *
 * @param path - The dotted path.
 * @returns Red, green, and blue.
 */
export function rgb(path: string): readonly [number, number, number] {
  const { hex } = color(path);
  const channel = (at: number): number => Number.parseInt(hex.slice(at, at + 2), 16);
  return [channel(1), channel(3), channel(5)];
}
