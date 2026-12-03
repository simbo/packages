import { readFile } from 'node:fs/promises';
import { env as processEnv } from 'node:process';

import type { Environment, EventPayload } from './github-actions-utils.types.js';

/**
 * Reads the event payload of the workflow run from the file at
 * `GITHUB_EVENT_PATH`.
 *
 * The name of the event is not part of the payload; read it from
 * `GITHUB_EVENT_NAME`.
 *
 * @param env - The environment variables.
 * @returns The parsed payload, or an empty object if `GITHUB_EVENT_PATH` is
 * empty or not set.
 * @throws {Error} if the file cannot be read, is not valid JSON, or does not
 * contain a JSON object.
 */
export async function readEventPayload(env: Environment = processEnv): Promise<EventPayload> {
  const path = env.GITHUB_EVENT_PATH ?? '';
  if (path === '') return {};
  let payload: unknown;
  try {
    payload = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw new Error(`Cannot read the event payload from "${path}".`, { cause: error });
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error(`Invalid event payload in "${path}" (expected a JSON object).`);
  }
  return payload as EventPayload;
}
