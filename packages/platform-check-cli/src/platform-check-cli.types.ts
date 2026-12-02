import type { Finding } from '@simbo/platform-check';

/**
 * Findings with the same check, change and message.
 */
export interface FindingGroup extends Omit<Finding, 'subject'> {
  /**
   * The subjects of the findings, in the order they were found.
   */
  subjects: string[];
}
