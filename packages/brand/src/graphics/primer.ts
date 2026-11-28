import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

/**
 * The themes of Primer that generic graphics follow.
 */
export type Theme = 'light' | 'dark';

/**
 * The functional color tokens of Primer that generic graphics use.
 */
export const PRIMER_TOKENS = ['bgColor-muted', 'fgColor-default', 'fgColor-muted', 'fgColor-accent'] as const;

/**
 * A functional color token of Primer that generic graphics use.
 */
export type PrimerToken = (typeof PRIMER_TOKENS)[number];

const root = dirname(createRequire(import.meta.url).resolve('@primer/primitives/package.json'));

/**
 * Takes the colors of a theme from the resolved tokens that Primer Primitives ships.
 *
 * @param tokens - The resolved tokens of the theme.
 * @param theme - The theme.
 * @returns The hex value of every token that generic graphics use.
 */
export function colorsOf(
  tokens: Record<string, { value?: unknown } | undefined>,
  theme: Theme,
): Record<PrimerToken, string> {
  const colors = {} as Record<PrimerToken, string>;
  for (const name of PRIMER_TOKENS) {
    const value = tokens[name]?.value;
    if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
      throw new Error(`Primer has no color ${name} in the theme ${theme}`);
    }
    colors[name] = value.toUpperCase();
  }
  return colors;
}

/**
 * Reads the colors of a theme.
 *
 * @param theme - The theme.
 * @returns The tokens of the theme.
 */
async function readTheme(theme: Theme): Promise<Record<PrimerToken, string>> {
  const path = join(root, 'dist/docs/functional/themes', `${theme}.json`);
  return colorsOf(JSON.parse(await readFile(path, 'utf8')) as Record<string, { value?: unknown } | undefined>, theme);
}

const [light, dark] = await Promise.all([readTheme('light'), readTheme('dark')]);
const themes: Readonly<Record<Theme, Record<PrimerToken, string>>> = { light, dark };

/**
 * Returns the colors of a theme, read once from the resolved tokens that Primer Primitives ships.
 *
 * @param theme - The theme.
 * @returns The hex value of every token that generic graphics use.
 */
export function primerColors(theme: Theme): Record<PrimerToken, string> {
  return { ...themes[theme] };
}
