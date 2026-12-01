import { failure, success } from '@simbo/cli-output';
import { formatLibs, formatTarget, type Finding, type PlatformCheckResult } from '@simbo/platform-check';
import { bold, dim, yellow } from 'yoctocolors';

import type { FindingGroup } from './platform-check-cli.types.js';

/**
 * Groups findings with the same check, change and message.
 *
 * @param findings - The findings.
 * @returns The groups, in the order of their first finding.
 */
export function groupFindings(findings: Finding[]): FindingGroup[] {
  const groups = new Map<string, FindingGroup>();
  for (const { subject, ...finding } of findings) {
    const key = `${finding.check}\0${finding.change}\0${finding.message}`;
    const group = groups.get(key);
    if (group) {
      group.subjects.push(subject);
    } else {
      groups.set(key, { ...finding, subjects: [subject] });
    }
  }
  return [...groups.values()];
}

/**
 * Formats the result of a platform check as report lines.
 *
 * @param result - The result.
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @returns The report lines.
 */
export function formatReport(result: PlatformCheckResult, esLibs: string[]): string[] {
  const { node, expected, data, findings } = result;
  const lines = [
    `${bold('Node.js')}  ${[
      `maintained ${node.maintained.join(', ')}`,
      ...(node.dropped.length > 0 ? [`dropped ${node.dropped.join(', ')}`] : []),
      `Active LTS ${node.activeLts ?? 'none'}`,
      `lowest supported ${node.lowestVersion ?? 'unknown'}`,
    ].join(' · ')}`,
  ];
  for (const [platform, targets] of Object.entries(expected)) {
    lines.push(
      `${bold(platform)}  target ${formatTarget(targets.target)} · lib ${formatLibs(targets.libs, esLibs)} · JSON modules ${targets.resolveJsonModule ? 'yes' : 'no'}`,
    );
  }
  lines.push(
    `${bold('Data')}  ${data
      .map(
        ({ name, installed, latest }) =>
          `${name} ${installed}${installed === latest ? '' : dim(` (${latest} available)`)}`,
      )
      .join(' · ')}`,
    '',
  );

  if (findings.length === 0) {
    lines.push(success('Everything is current.'));
    return lines;
  }
  const groups = groupFindings(findings);
  lines.push(failure(`${findings.length} finding${findings.length === 1 ? '' : 's'}:`));
  for (const { change, message, subjects } of groups) {
    lines.push(`  ${yellow(change)} ${message}`, ...subjects.map(subject => dim(`    ${subject}`)));
  }
  return lines;
}
