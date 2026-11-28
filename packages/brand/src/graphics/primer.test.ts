import { colorsOf, PRIMER_TOKENS, primerColors } from './primer.ts';

describe('primerColors', () => {
  it('reads every token that generic graphics use from both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const colors = primerColors(theme);
      expect(Object.keys(colors)).toEqual([...PRIMER_TOKENS]);
      for (const value of Object.values(colors)) expect(value).toMatch(/^#[\dA-F]{6}$/);
    }
  });
});

describe('colorsOf', () => {
  it('fails when Primer no longer has a token', () => {
    expect(() => colorsOf({ 'bgColor-muted': { value: '#ffffff' } }, 'light')).toThrow(
      'Primer has no color fgColor-default in the theme light',
    );
  });
});
