import { round } from './geometry.ts';

/**
 * An absolute SVG path command: its letter followed by its numbers.
 */
export type Command = readonly [string, ...number[]];

const ARITY: Readonly<Partial<Record<string, number>>> = { M: 2, L: 2, H: 1, V: 1, A: 7, C: 6, Z: 0 };

/**
 * Parses an SVG path of absolute commands.
 *
 * @param path - The path data.
 * @returns The commands; numbers after `M` continue as `L`.
 */
export function parsePath(path: string): Command[] {
  const tokens = path.match(/[a-z]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  const commands: Command[] = [];
  let index = 0;
  let letter = '';
  while (index < tokens.length) {
    const token = tokens[index] ?? '';
    if (/[a-z]/i.test(token)) {
      letter = token;
      index++;
    }
    const arity = ARITY[letter];
    if (arity === undefined || letter === letter.toLowerCase()) {
      throw new Error(`Unsupported path command "${letter}"`);
    }
    commands.push([letter, ...tokens.slice(index, index + arity).map(Number)]);
    index += arity;
    if (letter === 'M') letter = 'L';
  }
  return commands;
}

/**
 * Scales a path uniformly and moves it.
 *
 * @param commands - The commands to transform.
 * @param scale - The uniform scale.
 * @param dx - The move in x after scaling.
 * @param dy - The move in y after scaling.
 * @returns The transformed commands.
 */
export function transformPath(commands: readonly Command[], scale: number, dx: number, dy: number): Command[] {
  const x = (value = 0): number => value * scale + dx;
  const y = (value = 0): number => value * scale + dy;
  return commands.map(([letter, ...a]): Command => {
    switch (letter) {
      case 'M':
      case 'L': {
        return [letter, x(a[0]), y(a[1])];
      }
      case 'H': {
        return [letter, x(a[0])];
      }
      case 'V': {
        return [letter, y(a[0])];
      }
      case 'A': {
        const [rx = 0, ry = 0, rotation = 0, large = 0, sweep = 0, ex, ey] = a;
        return [letter, rx * scale, ry * scale, rotation, large, sweep, x(ex), y(ey)];
      }
      case 'C': {
        return [letter, x(a[0]), y(a[1]), x(a[2]), y(a[3]), x(a[4]), y(a[5])];
      }
      default: {
        return [letter];
      }
    }
  });
}

/**
 * Formats commands as SVG path data with coordinates rounded to two decimals.
 *
 * @param commands - The commands to format.
 * @returns The path data.
 */
export function formatPath(commands: readonly Command[]): string {
  return commands
    .map(([letter, ...a]) => {
      if (letter === 'A') {
        const [rx = 0, ry = 0, rotation, large, sweep, ex = 0, ey = 0] = a;
        return `A${round(rx)} ${round(ry)} ${rotation} ${large} ${sweep} ${round(ex)},${round(ey)}`;
      }
      const pairs: string[] = [];
      for (let index = 0; index < a.length; index += 2) {
        const first = String(round(a[index] ?? 0));
        pairs.push(index + 1 < a.length ? `${first},${round(a[index + 1] ?? 0)}` : first);
      }
      return letter + pairs.join(' ');
    })
    .join(' ');
}
