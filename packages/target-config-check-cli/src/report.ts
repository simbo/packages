import { failure, success } from '@simbo/cli-output';
import type { TargetConfigCheckResult } from '@simbo/target-config-check';
import { bold, dim } from 'yoctocolors';

/**
 * Formats a count with a noun.
 *
 * @param count - The count.
 * @param noun - The singular noun.
 * @returns The count and the noun, such as `2 findings`.
 */
function pluralize(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * Formats the result of a target configuration check as report lines: the
 * findings grouped by package, then a summary.
 *
 * @param result - The result.
 * @returns The report lines.
 */
export function formatReport(result: TargetConfigCheckResult): string[] {
  const { workspaces, findings } = result;
  const skipped = workspaces.filter(workspace => workspace.skipped).map(workspace => workspace.path);
  const checked = workspaces.length - skipped.length;
  const lines: string[] = [];

  const byWorkspace = Map.groupBy(findings, finding => finding.workspace);
  for (const [workspace, workspaceFindings] of byWorkspace) {
    lines.push(bold(workspace), ...workspaceFindings.map(({ file, message }) => `  ${file} ${dim('·')} ${message}`));
  }
  if (findings.length > 0) lines.push('');

  lines.push(
    findings.length === 0
      ? success(checked === 1 ? '1 package matches its target.' : `${checked} packages match their targets.`)
      : failure(
          `${pluralize(findings.length, 'finding')} in ${pluralize(byWorkspace.size, 'package')} of ${checked} checked.`,
        ),
  );
  if (skipped.length > 0) lines.push(dim(`Skipped private packages without a target: ${skipped.join(', ')}`));
  return lines;
}
