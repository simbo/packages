import { ascender, setCode, setText } from './text.ts';

describe('setText', () => {
  it('fails on a character the font has no glyph for', () => {
    expect(() => setText('📦 Packages', 'Regular', 26)).toThrow(/no glyph for "📦"/);
  });

  it('sets text as outlines in path data the brand formats itself', () => {
    const text = setText('Simbo’s Actions', 'Semibold', 100, 10, 200);
    expect(text.path).toMatch(/^M\d/);
    expect(text.path).not.toMatch(/NaN|e[+-]?\d/);
    expect(text.width).toBeGreaterThan(900);
    // Round letters overshoot the baseline a little.
    expect(text.bottom).toBeGreaterThan(200);
    expect(text.bottom).toBeLessThan(202);
  });

  it('scales with the cap height and reports descenders', () => {
    const small = setText('Packages', 'Semibold', 50);
    const large = setText('Packages', 'Semibold', 100);
    expect(large.width).toBeCloseTo(2 * small.width, 6);
    expect(large.bottom).toBeGreaterThan(20);
  });

  it('writes no empty lines after a move', () => {
    expect(setText('A', 'Regular', 100).path).not.toMatch(/M([\d.-]+),([\d.-]+) L\1,\2 /);
  });
});

describe('ascender', () => {
  it('is the top of the l', () => {
    expect(ascender('Semibold', 660)).toBe(706);
    expect(ascender('Regular', 660)).toBe(712);
  });
});

describe('setCode', () => {
  it('sets code on the grid of Fira Code, every character one advance wide', () => {
    const one = setCode('s', 'Medium', 100);
    const handle = setCode('simbo/packages', 'Medium', 100, 10, 200);
    expect(handle.width).toBeCloseTo(14 * one.width, 9);
    expect(handle.path).toMatch(/^M\d/);
    expect(handle.path).not.toMatch(/NaN|e[+-]?\d/);
    expect(handle.bottom).toBeGreaterThan(220);
  });

  it('applies the ligatures of Fira Code on the grid', () => {
    const arrow = setCode('=>', 'Regular', 100);
    const apart = setCode('=', 'Regular', 100).path + setCode('>', 'Regular', 100, arrow.width / 2).path;
    expect(arrow.width).toBeCloseTo(2 * setCode('=', 'Regular', 100).width, 9);
    expect(arrow.path).not.toBe(apart);
    expect(setCode('!==', 'Regular', 100).path).not.toBe(setCode('! ==', 'Regular', 100).path);
  });
});
