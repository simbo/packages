/**
 * The level of a result, as defined in section 3.27.10 of SARIF 2.1.0.
 */
export type SarifLevel = 'error' | 'warning' | 'note' | 'none';

/**
 * A result of a SARIF report, flattened from its run, rule and first location.
 */
export interface SarifResult {
  /**
   * The name of the tool that produced the result (`run.tool.driver.name`), or
   * an empty string if it is missing.
   */
  tool: string;

  /**
   * The ID of the rule (`result.ruleId`, else `result.rule.id`), if any.
   */
  ruleId: string | undefined;

  /**
   * The level of the result, with the defaults of SARIF 2.1.0 applied.
   */
  level: SarifLevel;

  /**
   * The message of the result as plain text, with placeholders replaced by
   * the arguments; an empty string if there is no message.
   */
  message: string;

  /**
   * The URI of the artifact of the first location, as given in the report
   * (often relative to a base such as `%SRCROOT%`), if any.
   */
  file: string | undefined;

  /**
   * The first line of the region of the first location, if given.
   */
  startLine: number | undefined;

  /**
   * The last line of the region of the first location, if given.
   */
  endLine: number | undefined;

  /**
   * The first column of the region of the first location, if given.
   */
  startColumn: number | undefined;

  /**
   * The column after the end of the region of the first location, if given.
   */
  endColumn: number | undefined;

  /**
   * The partial fingerprints of the result that the `fingerprints` option
   * names and that have string values, such as `commitSha` from Gitleaks or
   * `primaryLocationLineHash` from CodeQL; empty by default.
   */
  partialFingerprints: Record<string, string>;
}

/**
 * The options of `parseSarif()`.
 */
export interface ParseSarifOptions {
  /**
   * The names of the partial fingerprints to read, such as `['commitSha']`.
   * None are read by default, since some tools put personal data there, such
   * as the commit author and email of Gitleaks.
   *
   * @default []
   */
  fingerprints?: readonly string[];
}
