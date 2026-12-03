import type { Finding, FindingGroup } from './platform-check.types.js';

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
