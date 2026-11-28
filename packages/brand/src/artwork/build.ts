// Builds the artwork from its sources: outlines only, transforms baked in. Usage: node artwork/source/build.ts

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { writeFiles } from '../lib/exports.ts';

import { renderArtworkFiles } from './artwork.ts';
import { wordmarkCommands } from './wordmark.ts';

/**
 * The folder of the artwork.
 */
export const ARTWORK_DIRECTORY = fileURLToPath(new URL('../../artwork/', import.meta.url));

/**
 * The wordmark with stroke 20, the source of the outlined wordmark.
 */
export const WORDMARK_SOURCE = join(ARTWORK_DIRECTORY, 'exploration/wordmark/14-final-negative.svg');

/**
 * Renders every file of the artwork from the wordmark source.
 *
 * @returns The files by path relative to `artwork/`.
 */
export async function buildArtworkFiles(): Promise<Record<string, string>> {
  return renderArtworkFiles(wordmarkCommands(await readFile(WORDMARK_SOURCE, 'utf8')));
}

if (process.argv[1] === import.meta.filename) {
  await writeFiles(ARTWORK_DIRECTORY, await buildArtworkFiles());
}
