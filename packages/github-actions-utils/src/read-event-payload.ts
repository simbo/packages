import { readFile } from 'node:fs/promises';
import { env as processEnv } from 'node:process';

import type { EventPayload } from './github-actions-utils.types.js';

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
 * @throws {Error} if the file cannot be read, or does not contain a valid JSON
 * object.
 */
export async function readEventPayload(env: NodeJS.ProcessEnv = processEnv): Promise<EventPayload> {
  const path = env.GITHUB_EVENT_PATH ?? '';
  if (path === '') return {};
  let content: string;
  try {
    content = await readFile(path, 'utf8');
  } catch (error) {
    throw new Error(`Cannot read the event payload from "${path}".`, { cause: error });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(content);
  } catch (error) {
    throw invalidPayload(path, error);
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) throw invalidPayload(path);
  return payload as EventPayload;
}

/**
 * Creates the error for an event payload that is not a JSON object.
 *
 * @param path - The path of the event file.
 * @param cause - The error of parsing, if any.
 * @returns The error.
 */
function invalidPayload(path: string, cause?: unknown): Error {
  return new Error(
    `Invalid event payload in "${path}" (expected a JSON object).`,
    cause === undefined ? undefined : { cause },
  );
}
