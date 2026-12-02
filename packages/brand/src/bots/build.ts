// Cleans the PNG exports of the bots, checks them, and builds the bot files from them.
// Usage: node src/bots/build.ts

import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { cleanAndCheckExports, exportFileName, readerOf, writeFiles } from '../lib/exports.ts';
import type { ExportRules } from '../lib/exports.types.ts';

/**
 * The folder of the bots.
 */
export const BOTS_DIRECTORY = fileURLToPath(new URL('../../bots/', import.meta.url));

/**
 * The folder of the PNG exports from Pixelmator.
 */
export const EXPORTS_DIRECTORY = join(BOTS_DIRECTORY, 'source/exports');

/**
 * The bots by the start of their file names: `simbo[bot]` and `simbo-actions[bot]`.
 */
export const BOTS = ['simbo-bot', 'simbo-actions-bot'] as const;

/**
 * The largest logo a GitHub App accepts.
 */
export const MAX_LOGO_BYTES = 1024 * 1024;

/**
 * Which export makes which file of a bot: the large square file is the logo of the app.
 */
export const OUTPUTS = {
  '': { size: 512, round: false },
  '-round': { size: 512, round: true },
  '-large': { size: 1024, round: false },
  '-large-round': { size: 1024, round: true },
} as const;

/**
 * How the exports of each bot are named and checked.
 */
export const BOT_EXPORTS: readonly ExportRules[] = BOTS.map(prefix => ({ prefix, required: Object.values(OUTPUTS) }));

/**
 * Builds the files of the bots from cleaned exports.
 *
 * @param read - Reads a cleaned export by its file name.
 * @returns The files by path relative to `bots/`, and the problems found.
 */
export function buildBots(read: (name: string) => Uint8Array): {
  files: Record<string, Uint8Array>;
  problems: string[];
} {
  const files: Record<string, Uint8Array> = {};
  const problems: string[] = [];
  for (const bot of BOTS) {
    for (const [suffix, shape] of Object.entries(OUTPUTS)) {
      files[`${bot}${suffix}.png`] = read(exportFileName(bot, shape));
    }
    const logo = read(exportFileName(bot, OUTPUTS['-large']));
    if (logo.length > MAX_LOGO_BYTES) {
      problems.push(`${bot}-large.png: ${logo.length} bytes, more than a GitHub App logo may have`);
    }
  }
  return { files, problems };
}

if (process.argv[1] === import.meta.filename) {
  const { problems, files } = await cleanAndCheckExports(EXPORTS_DIRECTORY, BOT_EXPORTS);
  const built = problems.length > 0 ? undefined : buildBots(readerOf(files));
  const all = [...problems, ...(built?.problems ?? [])];
  if (built === undefined || all.length > 0) {
    process.stderr.write(`${all.join('\n')}\n`);
    process.exitCode = 1;
  } else {
    await writeFiles(BOTS_DIRECTORY, built.files);
  }
}
