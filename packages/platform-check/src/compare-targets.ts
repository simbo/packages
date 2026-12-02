import type { CompareTargetsOptions, Finding, PlatformTargets } from './platform-check.types.js';
import { formatTarget } from './typescript-libs.js';

/**
 * Compares configured TypeScript settings with the expected ones.
 *
 * @param subject - What the settings belong to, such as a file path.
 * @param expected - The settings that the environment supports.
 * @param actual - The configured settings.
 * @param options - Options for the comparison.
 * @returns The findings.
 */
export function compareTargets(
  subject: string,
  expected: PlatformTargets,
  actual: PlatformTargets,
  options: CompareTargetsOptions,
): Finding[] {
  const findings: Finding[] = [];
  const allowed = new Set(options.allowedLibs);

  const extra = actual.libs.filter(lib => !expected.libs.includes(lib) && !allowed.has(lib));
  if (extra.length > 0) {
    findings.push({
      check: 'lib',
      subject,
      change: 'lower',
      message: `lib provides APIs that not all supported environments have: ${extra.join(', ')}`,
    });
  }
  const missing = expected.libs.filter(lib => !actual.libs.includes(lib));
  if (options.reportBehind && missing.length > 0) {
    findings.push({
      check: 'lib',
      subject,
      change: 'raise',
      message: `lib can provide APIs that all supported environments have: ${missing.join(', ')}`,
    });
  }

  if (actual.target > expected.target) {
    findings.push({
      check: 'target',
      subject,
      change: 'lower',
      message: `target ${formatTarget(actual.target)} is ahead of the supported syntax ${formatTarget(expected.target)}`,
    });
  } else if (options.reportBehind && actual.target < expected.target) {
    findings.push({
      check: 'target',
      subject,
      change: 'raise',
      message: `target ${formatTarget(actual.target)} can be raised to ${formatTarget(expected.target)}`,
    });
  }

  if (actual.resolveJsonModule && !expected.resolveJsonModule) {
    findings.push({
      check: 'resolve-json-module',
      subject,
      change: 'lower',
      message: 'resolveJsonModule is enabled, but not all supported environments support JSON modules',
    });
  } else if (options.reportBehind && !actual.resolveJsonModule && expected.resolveJsonModule) {
    findings.push({
      check: 'resolve-json-module',
      subject,
      change: 'raise',
      message: 'resolveJsonModule can be enabled, as all supported environments support JSON modules',
    });
  }

  return findings;
}
