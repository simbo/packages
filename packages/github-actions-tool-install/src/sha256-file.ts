import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

/**
 * Computes the SHA-256 checksum of a file, reading it as a stream.
 *
 * @param path - The path of the file.
 * @returns The checksum as 64 lowercase hexadecimal characters.
 */
export async function sha256File(path: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
}
