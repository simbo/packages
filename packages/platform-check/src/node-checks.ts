import semver from 'semver';

import { getReleaseLines, toIsoDate } from './node-schedule.js';
import type { Finding, NodeSchedule, NodeSupport } from './platform-check.types.js';

/**
 * Checks that an `engines.node` range covers exactly the maintained Node.js
 * release lines. An open upper bound and the minimum patch version are not
 * checked.
 *
 * @param subject - The manifest path.
 * @param range - The `engines.node` range.
 * @param schedule - The release schedule.
 * @param date - The date to check against.
 * @param droppedLines - Major versions of maintained release lines that are deliberately not supported.
 * @returns The findings.
 */
export function checkEngines(
  subject: string,
  range: string,
  schedule: NodeSchedule,
  date: Date,
  droppedLines: number[] = [],
): Finding[] {
  if (semver.validRange(range) === null) {
    return [{ check: 'engines', subject, change: 'update', message: `engines.node is not a valid range: ${range}` }];
  }
  const today = toIsoDate(date);
  const findings: Finding[] = [];
  const lines = getReleaseLines(schedule).toSorted((a, b) => a.major - b.major);
  for (const { major, start, end } of lines) {
    if (start > today || (droppedLines.includes(major) && today < end)) continue;
    const covered = semver.intersects(range, `^${major}.0.0`);
    if (!covered && today < end) {
      findings.push({
        check: 'engines',
        subject,
        change: 'add',
        message: `engines.node ${range} does not cover the maintained Node.js ${major}`,
      });
    } else if (covered && today >= end) {
      findings.push({
        check: 'engines',
        subject,
        change: 'remove',
        message: `engines.node ${range} still covers Node.js ${major}, which reached its end of life on ${end}`,
      });
    }
  }
  return findings;
}

/**
 * Checks that an `@types/node` range follows the lowest maintained Node.js
 * release line. Specifiers with a protocol, such as `catalog:`, are skipped.
 *
 * @param subject - The manifest path.
 * @param range - The `@types/node` range.
 * @param support - The maintained release lines.
 * @returns The findings.
 */
export function checkTypesNode(subject: string, range: string, support: NodeSupport): Finding[] {
  // Protocols such as `catalog:`, `workspace:` or `npm:` are resolved elsewhere.
  if (semver.validRange(range) === null && /^[a-z]+:/u.test(range)) return [];
  const lowest = support.maintained.at(0);
  const major = semver.validRange(range) === null ? undefined : semver.minVersion(range)?.major;
  if (lowest === undefined || major === lowest) return [];
  return [
    {
      check: 'types-node',
      subject,
      change: major === undefined ? 'update' : major > lowest ? 'lower' : 'raise',
      message: `@types/node ${range} does not follow the lowest maintained Node.js ${lowest}`,
    },
  ];
}

/**
 * Finds the release line that an `.nvmrc` should hold: the Active LTS line,
 * or, if the repository drops it, the highest supported line with LTS status.
 *
 * @param schedule - The release schedule.
 * @param date - The date to check against.
 * @param support - The maintained release lines.
 * @param droppedLines - Major versions of maintained release lines that are deliberately not supported.
 * @returns The major version, or `undefined` without an Active LTS line or a supported line with LTS status.
 */
export function getNvmrcLine(
  schedule: NodeSchedule,
  date: Date,
  support: NodeSupport,
  droppedLines: number[] = [],
): number | undefined {
  if (support.activeLts === undefined) return undefined;
  if (!droppedLines.includes(support.activeLts)) return support.activeLts;
  const today = toIsoDate(date);
  return support.maintained.findLast(major => {
    const { lts } = schedule[`v${major}`] ?? {};
    return !droppedLines.includes(major) && lts !== undefined && lts <= today;
  });
}

/**
 * Checks that an `.nvmrc` holds a version of the expected release line, the
 * Active LTS line unless the repository drops it. Aliases such as `lts/*`
 * are not checked.
 *
 * @param subject - The `.nvmrc` path.
 * @param content - The content of the file.
 * @param support - The maintained release lines.
 * @param expected - The expected major version, from {@link getNvmrcLine}.
 * @returns The findings.
 */
export function checkNvmrc(
  subject: string,
  content: string,
  support: NodeSupport,
  expected: number | undefined,
): Finding[] {
  const version = content.trim();
  if (expected === undefined || !/^v?\d/u.test(version)) return [];
  const major = semver.coerce(version)?.major;
  if (major === expected) return [];
  const line = expected === support.activeLts ? 'the Active LTS' : 'the highest supported LTS';
  return [
    {
      check: 'nvmrc',
      subject,
      change: 'update',
      message: `.nvmrc ${version} is not ${line} Node.js ${expected}`,
    },
  ];
}
