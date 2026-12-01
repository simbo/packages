import { describe, expect, it } from 'vitest';

import { createFetch, SCHEDULE } from '../tests/fixture.js';

import { fetchNodeSchedule, getNodeSupport, getReleaseLines, NODE_SCHEDULE_URL, toIsoDate } from './node-schedule.js';

describe('getNodeSupport()', () => {
  it('lists the maintained release lines and the Active LTS line', () => {
    expect(getNodeSupport(SCHEDULE, new Date('2026-12-01'))).toEqual({ maintained: [22, 24, 26], activeLts: 26 });
  });

  it('drops a release line on its end of life date', () => {
    expect(getNodeSupport(SCHEDULE, new Date('2026-04-30')).maintained).toEqual([22, 24, 26]);
    expect(getNodeSupport(SCHEDULE, new Date('2026-04-29')).maintained).toEqual([20, 22, 24, 26]);
  });

  it('has no Active LTS line between the end of one and the start of the next', () => {
    expect(getNodeSupport(SCHEDULE, new Date('2026-10-25'))).toEqual({
      maintained: [22, 24, 26],
      activeLts: undefined,
    });
  });
});

describe('getReleaseLines()', () => {
  it('ignores release lines without an integer major version', () => {
    expect(getReleaseLines(SCHEDULE).map(line => line.major)).toEqual([20, 22, 23, 24, 26, 28]);
  });
});

describe('fetchNodeSchedule()', () => {
  it('fetches the schedule', async () => {
    await expect(fetchNodeSchedule(createFetch())).resolves.toEqual(SCHEDULE);
  });

  it('fails if the schedule cannot be fetched', async () => {
    const fetchFn = async (): Promise<Response> => new Response('', { status: 503, statusText: 'Unavailable' });

    await expect(fetchNodeSchedule(fetchFn)).rejects.toThrow('503 Unavailable');
  });

  it('fetches from the nodejs/Release repository', () => {
    expect(NODE_SCHEDULE_URL).toBe('https://raw.githubusercontent.com/nodejs/Release/main/schedule.json');
  });
});

describe('toIsoDate()', () => {
  it('formats a date in UTC', () => {
    expect(toIsoDate(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-01');
  });
});
