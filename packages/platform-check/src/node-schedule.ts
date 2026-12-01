import type { FetchFn, NodeSchedule, NodeSupport } from './platform-check.types.js';

const ISO_DATE_LENGTH = 10;

const FETCH_TIMEOUT = 30_000;

/**
 * The URL of the Node.js release schedule.
 */
export const NODE_SCHEDULE_URL = 'https://raw.githubusercontent.com/nodejs/Release/main/schedule.json';

/**
 * Fetches the Node.js release schedule.
 *
 * @param fetchFn - The function to fetch the schedule with.
 * @returns The release schedule.
 * @throws {Error} If the schedule cannot be fetched.
 */
export async function fetchNodeSchedule(fetchFn: FetchFn = globalThis.fetch): Promise<NodeSchedule> {
  const response = await fetchFn(NODE_SCHEDULE_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT) });
  if (!response.ok) {
    throw new Error(`Failed to fetch the Node.js release schedule: ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as NodeSchedule;
}

/**
 * Formats a date as `YYYY-MM-DD` in UTC.
 *
 * @param date - The date.
 * @returns The formatted date.
 */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, ISO_DATE_LENGTH);
}

/**
 * Lists the release lines of the schedule with an integer major version.
 *
 * @param schedule - The release schedule.
 * @returns The release lines with their major versions.
 */
export function getReleaseLines(schedule: NodeSchedule): { major: number; start: string; end: string }[] {
  return Object.entries(schedule)
    .map(([line, { start, end }]) => ({ major: /^v(?<major>\d+)$/u.exec(line)?.groups?.major, start, end }))
    .filter(line => line.major !== undefined)
    .map(({ major, start, end }) => ({ major: Number(major), start, end }));
}

/**
 * Determines the release lines that Node.js maintains on a date.
 *
 * @param schedule - The release schedule.
 * @param date - The date.
 * @returns The maintained release lines and the Active LTS line.
 */
export function getNodeSupport(schedule: NodeSchedule, date: Date): NodeSupport {
  const today = toIsoDate(date);
  const maintained = getReleaseLines(schedule)
    .filter(({ start, end }) => start <= today && today < end)
    .map(({ major }) => major)
    .toSorted((a, b) => a - b);
  const activeLts = maintained.find(major => {
    const { lts, maintenance } = schedule[`v${major}`] ?? {};
    return lts !== undefined && lts <= today && (maintenance === undefined || today < maintenance);
  });
  return { maintained, activeLts };
}
