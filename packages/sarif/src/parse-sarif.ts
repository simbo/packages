import { SarifError } from './sarif-error.js';
import type { ParseSarifOptions, SarifLevel, SarifResult } from './sarif.types.js';

/**
 * The levels of a result defined by SARIF 2.1.0, section 3.27.10.
 */
const LEVELS: ReadonlySet<string> = new Set<SarifLevel>(['error', 'warning', 'note', 'none']);

/**
 * Matches the placeholders `{0}`, `{1}`, … and the escaped braces `{{` and
 * `}}` of a message string (SARIF 2.1.0, section 3.11.5).
 */
const PLACEHOLDER_PATTERN = /\{\{|\}\}|\{(\d+)\}/gu;

/**
 * Reads the results of a SARIF 2.1.0 report into a flat list, in the order of
 * the runs and their results.
 *
 * Only the fields of {@link SarifResult} are read, from the result, its rule
 * descriptor and its first physical location. Everything else, such as code
 * snippets, properties, fixes and code flows, is left out.
 *
 * The defaults of SARIF 2.1.0 are applied where they need nothing but the
 * report:
 *
 * - The rule descriptor is found by `rule.index` or `ruleIndex`, else by
 *   `ruleId`, in the rules of the driver or of the extension that
 *   `rule.toolComponent` refers to (sections 3.27.5 to 3.27.7, 3.52).
 * - The level is `result.level`; else `'none'` if `kind` is present and not
 *   `'fail'`; else the `defaultConfiguration.level` of the rule descriptor; else
 *   `'warning'` (sections 3.27.9, 3.27.10). Configuration overrides of an
 *   invocation are not applied.
 * - The message is `message.text`, else the message string of `message.id`
 *   from the rule descriptor or the tool component (section 3.11.7), with the
 *   placeholders `{n}` replaced by `message.arguments` (section 3.11.5).
 *   Escaped braces are unescaped only in messages with arguments and in
 *   message strings looked up by ID; a placeholder without an argument stays.
 * - The file is the `uri` of the artifact location, else that of the artifact
 *   it refers to by `index` (section 3.4).
 * - Only the partial fingerprints named in `options.fingerprints` are read;
 *   none by default, since tools such as Gitleaks put personal data there.
 *
 * Missing or malformed optional parts are skipped, not reported.
 *
 * @param content - The SARIF report as JSON.
 * @param options - The partial fingerprints to read.
 * @returns The results of all runs.
 * @throws {SarifError} if the report is no valid JSON, no object, or has no
 * `runs` array.
 * @see https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html
 */
export function parseSarif(content: string, options: ParseSarifOptions = {}): SarifResult[] {
  let report: unknown;
  try {
    report = JSON.parse(content);
  } catch (error) {
    throw new SarifError('The SARIF report is no valid JSON.', { cause: error });
  }
  const root = asRecord(report);
  if (!root) {
    throw new SarifError('The SARIF report is no JSON object.');
  }
  if (!Array.isArray(root.runs)) {
    throw new SarifError('The SARIF report has no "runs" array.');
  }
  const fingerprints = options.fingerprints ?? [];
  return root.runs.flatMap(run => readRun(asRecord(run) ?? {}, fingerprints));
}

/**
 * Reads the results of a run.
 *
 * @param run - The run.
 * @param fingerprints - The names of the partial fingerprints to read.
 * @returns The results.
 */
function readRun(run: Record<string, unknown>, fingerprints: readonly string[]): SarifResult[] {
  const tool = asRecord(run.tool);
  const driver = asRecord(tool?.driver);
  const extensions = asArray(tool?.extensions);
  const artifacts = asArray(run.artifacts);
  const toolName = asString(driver?.name) ?? '';

  return asArray(run.results).map(value => {
    const result = asRecord(value) ?? {};
    const reference = asRecord(result.rule);
    const ruleId = asString(result.ruleId) ?? asString(reference?.id);
    const component = findComponent(asRecord(reference?.toolComponent), driver, extensions);
    const rule = findRule(asArray(component?.rules), asIndex(reference?.index) ?? asIndex(result.ruleIndex), ruleId);
    const location = asRecord(asArray(result.locations)[0]);

    return {
      tool: toolName,
      ruleId,
      level: readLevel(result, rule),
      message: readMessage(asRecord(result.message), rule, component),
      ...readLocation(asRecord(location?.physicalLocation), artifacts),
      partialFingerprints: readFingerprints(asRecord(result.partialFingerprints), fingerprints),
    };
  });
}

/**
 * Reads the file and region of a physical location.
 *
 * @param location - The physical location, if any.
 * @param artifacts - The artifacts of the run.
 * @returns The file and the region.
 */
function readLocation(
  location: Record<string, unknown> | undefined,
  artifacts: unknown[],
): Pick<SarifResult, 'file' | 'startLine' | 'endLine' | 'startColumn' | 'endColumn'> {
  const region = asRecord(location?.region);
  return {
    file: readFile(asRecord(location?.artifactLocation), artifacts),
    startLine: asPositive(region?.startLine),
    endLine: asPositive(region?.endLine),
    startColumn: asPositive(region?.startColumn),
    endColumn: asPositive(region?.endColumn),
  };
}

/**
 * Finds the tool component that holds the rule descriptor of a result.
 *
 * @param reference - The `toolComponent` of the rule reference, if any.
 * @param driver - The driver of the run.
 * @param extensions - The extensions of the run.
 * @returns The extension the reference refers to by index, GUID or name, else
 * the driver.
 */
function findComponent(
  reference: Record<string, unknown> | undefined,
  driver: Record<string, unknown> | undefined,
  extensions: unknown[],
): Record<string, unknown> | undefined {
  if (!reference) {
    return driver;
  }
  const index = asIndex(reference.index);
  if (index !== undefined) {
    return asRecord(extensions[index]);
  }
  const guid = asString(reference.guid);
  const name = asString(reference.name);
  const extension = extensions
    .map(value => asRecord(value))
    .find(
      component => (guid !== undefined && component?.guid === guid) || (name !== undefined && component?.name === name),
    );
  return extension ?? driver;
}

/**
 * Finds the rule descriptor of a result.
 *
 * @param rules - The rule descriptors of the tool component.
 * @param index - The index of the rule descriptor, if given.
 * @param ruleId - The rule ID, if given; without an exact match, a
 * hierarchical ID such as `C2001/a/b` matches the descriptor of its longest
 * leading component, `C2001/a` before `C2001` (SARIF 2.1.0, section 3.27.5).
 * @returns The rule descriptor, if found.
 */
function findRule(
  rules: unknown[],
  index: number | undefined,
  ruleId: string | undefined,
): Record<string, unknown> | undefined {
  if (index !== undefined) {
    return asRecord(rules[index]);
  }
  if (ruleId === undefined) {
    return undefined;
  }
  const descriptors = rules.map(value => asRecord(value));
  let parent: Record<string, unknown> | undefined;
  let parentLength = 0;
  for (const rule of descriptors) {
    const id = asString(rule?.id);
    if (id === ruleId) {
      return rule;
    }
    if (id === undefined || id.length <= parentLength || !ruleId.startsWith(`${id}/`)) {
      continue;
    }
    parent = rule;
    parentLength = id.length;
  }
  return parent;
}

/**
 * Reads the level of a result (SARIF 2.1.0, sections 3.27.9 and 3.27.10).
 *
 * @param result - The result.
 * @param rule - The rule descriptor, if found.
 * @returns The level.
 */
function readLevel(result: Record<string, unknown>, rule: Record<string, unknown> | undefined): SarifLevel {
  const level = asLevel(result.level);
  if (level) {
    return level;
  }
  if ((asString(result.kind) ?? 'fail') !== 'fail') {
    return 'none';
  }
  return asLevel(asRecord(rule?.defaultConfiguration)?.level) ?? 'warning';
}

/**
 * Reads the message of a result as plain text (SARIF 2.1.0, section 3.11).
 *
 * @param message - The message object, if any.
 * @param rule - The rule descriptor, if found.
 * @param component - The tool component of the rule, if found.
 * @returns The message, or an empty string.
 */
function readMessage(
  message: Record<string, unknown> | undefined,
  rule: Record<string, unknown> | undefined,
  component: Record<string, unknown> | undefined,
): string {
  const args = asArray(message?.arguments).map(value => asString(value));
  const text = asString(message?.text);
  if (text !== undefined) {
    return args.length > 0 ? formatMessage(text, args) : text;
  }
  const id = asString(message?.id);
  if (id === undefined) {
    return '';
  }
  const template =
    lookupMessageString(asRecord(rule?.messageStrings), id) ??
    lookupMessageString(asRecord(component?.globalMessageStrings), id);
  return template === undefined ? '' : formatMessage(template, args);
}

/**
 * Looks up the plain text of a message string by its ID.
 *
 * @param strings - The message strings, if any.
 * @param id - The message ID.
 * @returns The text, if found.
 */
function lookupMessageString(strings: Record<string, unknown> | undefined, id: string): string | undefined {
  return strings && Object.hasOwn(strings, id) ? asString(asRecord(strings[id])?.text) : undefined;
}

/**
 * Replaces the placeholders of a message string with its arguments and
 * unescapes doubled braces (SARIF 2.1.0, section 3.11.5).
 *
 * @param template - The message string.
 * @param args - The arguments; `undefined` for arguments that are no strings.
 * @returns The message.
 */
function formatMessage(template: string, args: (string | undefined)[]): string {
  return template.replaceAll(PLACEHOLDER_PATTERN, (match, index: string | undefined) =>
    index === undefined ? match.slice(1) : (args[Number(index)] ?? match),
  );
}

/**
 * Reads the URI of an artifact location (SARIF 2.1.0, section 3.4).
 *
 * @param location - The artifact location, if any.
 * @param artifacts - The artifacts of the run.
 * @returns The URI, if any.
 */
function readFile(location: Record<string, unknown> | undefined, artifacts: unknown[]): string | undefined {
  const uri = asString(location?.uri);
  if (uri !== undefined) {
    return uri;
  }
  const index = asIndex(location?.index);
  return index === undefined ? undefined : asString(asRecord(asRecord(artifacts[index])?.location)?.uri);
}

/**
 * Reads the named partial fingerprints that have string values.
 *
 * @param values - The partial fingerprints of the result, if any.
 * @param names - The names of the partial fingerprints to read.
 * @returns The fingerprints.
 */
function readFingerprints(
  values: Record<string, unknown> | undefined,
  names: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    names.flatMap(name => {
      const value = values && Object.hasOwn(values, name) ? values[name] : undefined;
      return typeof value === 'string' ? [[name, value]] : [];
    }),
  );
}

/**
 * Narrows a value to a JSON object.
 *
 * @param value - The value.
 * @returns The object, or `undefined` for other values.
 */
function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/**
 * Narrows a value to an array.
 *
 * @param value - The value.
 * @returns The array, or an empty array for other values.
 */
function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/**
 * Narrows a value to a string.
 *
 * @param value - The value.
 * @returns The string, or `undefined` for other values.
 */
function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/**
 * Narrows a value to an array index.
 *
 * @param value - The value.
 * @returns The non-negative integer, or `undefined` for other values.
 */
function asIndex(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : undefined;
}

/**
 * Narrows a value to a line or column number.
 *
 * @param value - The value.
 * @returns The positive integer, or `undefined` for other values.
 */
function asPositive(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && (value as number) >= 1 ? (value as number) : undefined;
}

/**
 * Narrows a value to a level.
 *
 * @param value - The value.
 * @returns The level, or `undefined` for other values.
 */
function asLevel(value: unknown): SarifLevel | undefined {
  return typeof value === 'string' && LEVELS.has(value) ? (value as SarifLevel) : undefined;
}
