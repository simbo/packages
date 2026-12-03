import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readEventPayload } from './read-event-payload.js';

let root: string;

/**
 * Writes an event file to the temporary root.
 *
 * @param content - The content of the file.
 * @returns The absolute path of the file.
 */
async function writeEventFile(content: string): Promise<string> {
  const path = join(root, 'event.json');
  await writeFile(path, content);
  return path;
}

describe('readEventPayload', () => {
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'read-event-payload-'));
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  });

  it('reads the payload from the file of GITHUB_EVENT_PATH', async () => {
    const payload = { action: 'opened', pull_request: { number: 7, labels: [{ name: 'bug' }] } };
    vi.stubEnv('GITHUB_EVENT_PATH', await writeEventFile(JSON.stringify(payload)));
    await expect(readEventPayload()).resolves.toEqual(payload);
  });

  it('reads the path from the given environment', async () => {
    vi.stubEnv('GITHUB_EVENT_PATH', undefined);
    const path = await writeEventFile('{"ref":"refs/heads/main"}');
    await expect(readEventPayload({ GITHUB_EVENT_PATH: path })).resolves.toEqual({ ref: 'refs/heads/main' });
  });

  it.each([undefined, ''])('returns an empty object if GITHUB_EVENT_PATH is %j', async value => {
    vi.stubEnv('GITHUB_EVENT_PATH', value);
    await expect(readEventPayload()).resolves.toEqual({});
  });

  it('rejects a file that does not exist and names the path', async () => {
    const path = join(root, 'missing.json');
    const rejection: unknown = await readEventPayload({ GITHUB_EVENT_PATH: path }).catch((error: unknown) => error);
    expect(rejection).toBeInstanceOf(Error);
    expect(rejection).toHaveProperty('message', `Cannot read the event payload from "${path}".`);
    expect(rejection).toHaveProperty('cause.code', 'ENOENT');
  });

  it('rejects invalid JSON and names the path', async () => {
    const path = await writeEventFile('{"action":');
    const rejection: unknown = await readEventPayload({ GITHUB_EVENT_PATH: path }).catch((error: unknown) => error);
    expect(rejection).toBeInstanceOf(Error);
    expect(rejection).toHaveProperty('message', `Invalid event payload in "${path}" (expected a JSON object).`);
    expect((rejection as Error).cause).toBeInstanceOf(SyntaxError);
  });

  it.each(['null', '[]', '42', '"push"'])('rejects %s, which is not a JSON object', async content => {
    const path = await writeEventFile(content);
    await expect(readEventPayload({ GITHUB_EVENT_PATH: path })).rejects.toThrow(
      `Invalid event payload in "${path}" (expected a JSON object).`,
    );
  });
});
