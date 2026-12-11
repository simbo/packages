import { describe, expect, it } from 'vitest';

import { parseSarif } from './parse-sarif.js';
import { SarifError } from './sarif-error.js';
import type { SarifResult } from './sarif.types.js';

const SCHEMA = 'https://json.schemastore.org/sarif-2.1.0.json';

/**
 * Builds a report with one run.
 *
 * @param run - The run.
 * @returns The report as JSON.
 */
function report(run: Record<string, unknown>): string {
  return JSON.stringify({ $schema: SCHEMA, version: '2.1.0', runs: [run] });
}

const empty: Omit<SarifResult, 'tool'> = {
  ruleId: undefined,
  level: 'warning',
  message: '',
  file: undefined,
  startLine: undefined,
  endLine: undefined,
  startColumn: undefined,
  endColumn: undefined,
  partialFingerprints: {},
};

describe('parseSarif', () => {
  it('reads a report of Gitleaks with the commit as partial fingerprint', () => {
    const content = report({
      tool: {
        driver: {
          name: 'gitleaks',
          semanticVersion: 'v8.30.0',
          informationUri: 'https://github.com/gitleaks/gitleaks',
          rules: [{ id: 'github-pat', shortDescription: { text: 'Uncovered a GitHub Personal Access Token.' } }],
        },
      },
      results: [
        {
          message: { text: 'github-pat has detected secret for file src/config.ts at commit 0123456789abcdef.' },
          ruleId: 'github-pat',
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: 'src/config.ts' },
                region: { startLine: 12, startColumn: 15, endLine: 12, endColumn: 55, snippet: { text: 'REDACTED' } },
              },
            },
          ],
          partialFingerprints: {
            commitSha: '0123456789abcdef',
            author: 'Jane Doe',
            email: 'jane@example.com',
            date: '2026-12-01T10:00:00Z',
          },
          properties: { tags: [] },
        },
      ],
    });

    expect(parseSarif(content, { fingerprints: ['commitSha'] })).toEqual<SarifResult[]>([
      {
        tool: 'gitleaks',
        ruleId: 'github-pat',
        level: 'warning',
        message: 'github-pat has detected secret for file src/config.ts at commit 0123456789abcdef.',
        file: 'src/config.ts',
        startLine: 12,
        endLine: 12,
        startColumn: 15,
        endColumn: 55,
        partialFingerprints: { commitSha: '0123456789abcdef' },
      },
    ]);
  });

  it('reads no partial fingerprints by default', () => {
    const content = report({
      tool: { driver: { name: 'gitleaks' } },
      results: [{ partialFingerprints: { commitSha: '0123456789abcdef', email: 'jane@example.com' } }],
    });

    expect(parseSarif(content)[0]?.partialFingerprints).toEqual({});
    expect(parseSarif(content, { fingerprints: [] })[0]?.partialFingerprints).toEqual({});
  });

  it('reads only named partial fingerprints that exist as own string values', () => {
    const content = report({
      tool: { driver: { name: 'scanner' } },
      results: [{ partialFingerprints: { hash: 'abc', count: 1 } }, {}],
    });

    expect(
      parseSarif(content, { fingerprints: ['hash', 'count', 'missing', 'toString', '__proto__'] }).map(
        ({ partialFingerprints }) => partialFingerprints,
      ),
    ).toEqual([{ hash: 'abc' }, {}]);
  });

  it('takes the level from the default configuration of the rule', () => {
    const content = report({
      tool: {
        driver: {
          name: 'CodeQL',
          rules: [
            { id: 'js/unused-local-variable', defaultConfiguration: { level: 'note' } },
            { id: 'js/sql-injection', defaultConfiguration: { level: 'error' } },
            { id: 'js/no-level' },
          ],
        },
      },
      results: [
        { ruleId: 'js/sql-injection', ruleIndex: 1, message: { text: 'Query built from [user input](1).' } },
        { ruleId: 'js/unused-local-variable', message: { text: 'Unused variable x.' } },
        { ruleId: 'js/no-level', message: { text: 'No level.' } },
        { ruleId: 'js/sql-injection', level: 'warning', message: { text: 'Explicit level.' } },
        { ruleId: 'js/unknown', message: { text: 'Unknown rule.' } },
      ],
    });

    expect(parseSarif(content).map(({ ruleId, level }) => ({ ruleId, level }))).toEqual([
      { ruleId: 'js/sql-injection', level: 'error' },
      { ruleId: 'js/unused-local-variable', level: 'note' },
      { ruleId: 'js/no-level', level: 'warning' },
      { ruleId: 'js/sql-injection', level: 'warning' },
      { ruleId: 'js/unknown', level: 'warning' },
    ]);
  });

  it('finds rules in extensions by the tool component of the rule reference', () => {
    const content = report({
      tool: {
        driver: { name: 'CodeQL', rules: [{ id: 'js/driver-rule', defaultConfiguration: { level: 'note' } }] },
        extensions: [
          { name: 'codeql/javascript-queries', rules: [{ id: 'js/xss', defaultConfiguration: { level: 'error' } }] },
          {
            name: 'codeql/javascript-extra',
            guid: 'e3a1b9f0-0000-4000-8000-000000000001',
            rules: [{ id: 'js/extra', defaultConfiguration: { level: 'note' } }],
          },
        ],
      },
      results: [
        { rule: { id: 'js/xss', index: 0, toolComponent: { index: 0 } }, message: { text: 'XSS.' } },
        {
          ruleId: 'js/extra',
          rule: { toolComponent: { guid: 'e3a1b9f0-0000-4000-8000-000000000001' } },
          message: { text: 'By GUID.' },
        },
        {
          ruleId: 'js/extra',
          rule: { toolComponent: { name: 'codeql/javascript-extra' } },
          message: { text: 'Name.' },
        },
        { ruleId: 'js/driver-rule', rule: { toolComponent: { name: 'unknown' } }, message: { text: 'Driver.' } },
        { ruleId: 'js/xss', rule: { toolComponent: { index: 7 } }, message: { text: 'Missing extension.' } },
      ],
    });

    expect(parseSarif(content).map(({ ruleId, level }) => ({ ruleId, level }))).toEqual([
      { ruleId: 'js/xss', level: 'error' },
      { ruleId: 'js/extra', level: 'note' },
      { ruleId: 'js/extra', level: 'note' },
      { ruleId: 'js/driver-rule', level: 'note' },
      { ruleId: 'js/xss', level: 'warning' },
    ]);
  });

  it('matches a hierarchical rule ID to the rule descriptor of its leading component', () => {
    const content = report({
      tool: { driver: { name: 'Compiler', rules: [{ id: 'C2001', defaultConfiguration: { level: 'error' } }] } },
      results: [{ ruleId: 'C2001/forward-declaration', message: { text: 'Forward declaration.' } }],
    });

    expect(parseSarif(content)[0]?.level).toBe('error');
  });

  it('matches a hierarchical rule ID to the rule descriptor of its longest leading component', () => {
    const content = report({
      tool: {
        driver: {
          name: 'Compiler',
          rules: [
            { id: 'C2001', defaultConfiguration: { level: 'note' } },
            { id: 'C2001/a', defaultConfiguration: { level: 'error' } },
            { id: 'C2001/a/b/c', defaultConfiguration: { level: 'none' } },
            { id: 'C20', defaultConfiguration: { level: 'none' } },
          ],
        },
      },
      results: [{ ruleId: 'C2001/a/b' }, { ruleId: 'C2001/x' }, { ruleId: 'C2001/a' }, { ruleId: 'C3000/a' }],
    });

    expect(parseSarif(content).map(({ level }) => level)).toEqual(['error', 'note', 'error', 'warning']);
  });

  it('uses the level none for results whose kind is not fail', () => {
    const content = report({
      tool: { driver: { name: 'Checker', rules: [{ id: 'R1', defaultConfiguration: { level: 'error' } }] } },
      results: [
        { ruleId: 'R1', kind: 'pass', message: { text: 'Passed.' } },
        { ruleId: 'R1', kind: 'review', message: { text: 'Review.' } },
        { ruleId: 'R1', kind: 'fail', message: { text: 'Failed.' } },
      ],
    });

    expect(parseSarif(content).map(({ level }) => level)).toEqual(['none', 'none', 'error']);
  });

  it('looks up message strings by ID and replaces the placeholders with the arguments', () => {
    const content = report({
      tool: {
        driver: {
          name: 'Linter',
          globalMessageStrings: { generic: { text: 'Problem in {0}.' } },
          rules: [
            {
              id: 'unused',
              messageStrings: {
                default: { text: "Variable '{0}' is unused in '{1}'; {0} was declared in line {2}." },
                braces: { text: 'Use {{ {0} }} instead of {1}.' },
              },
            },
          ],
        },
      },
      results: [
        { ruleId: 'unused', message: { id: 'default', arguments: ['x', 'main', '4'] } },
        { ruleId: 'unused', message: { id: 'braces', arguments: ['x'] } },
        { ruleId: 'unused', message: { id: 'generic', arguments: ['main.ts'] } },
        { ruleId: 'unused', message: { id: 'missing' } },
        { ruleId: 'unused', message: { id: 'constructor' } },
        { ruleId: 'unused', message: { text: 'Text {0} with {{arguments}}.', arguments: ['wins'] } },
        { ruleId: 'unused', message: { text: 'Text {0} without {{arguments}}.' } },
        { ruleId: 'unused', message: { markdown: '**Markdown only**' } },
      ],
    });

    expect(parseSarif(content).map(({ message }) => message)).toEqual([
      "Variable 'x' is unused in 'main'; x was declared in line 4.",
      'Use { x } instead of {1}.',
      'Problem in main.ts.',
      '',
      '',
      'Text wins with {arguments}.',
      'Text {0} without {{arguments}}.',
      '',
    ]);
  });

  it('reads the file from the artifacts of the run if the location refers to one by index', () => {
    const content = report({
      tool: { driver: { name: 'osv-scanner' } },
      artifacts: [{ location: { uri: 'package-lock.json' } }, { location: { uri: 'go.mod', uriBaseId: '%SRCROOT%' } }],
      results: [
        {
          ruleId: 'GHSA-1',
          message: { text: 'Vulnerable.' },
          locations: [{ physicalLocation: { artifactLocation: { index: 1 } } }],
        },
        {
          ruleId: 'GHSA-2',
          message: { text: 'Vulnerable.' },
          locations: [{ physicalLocation: { artifactLocation: { index: 5 } } }],
        },
      ],
    });

    expect(parseSarif(content).map(({ file }) => file)).toEqual(['go.mod', undefined]);
  });

  it('reads results of all runs in order', () => {
    const content = JSON.stringify({
      version: '2.1.0',
      runs: [
        { tool: { driver: { name: 'first' } }, results: [{ ruleId: 'a' }, { ruleId: 'b' }] },
        { tool: { driver: { name: 'second' } }, results: [] },
        { tool: { driver: { name: 'third' } }, results: [{ ruleId: 'c' }] },
      ],
    });

    expect(parseSarif(content).map(({ tool, ruleId }) => [tool, ruleId])).toEqual([
      ['first', 'a'],
      ['first', 'b'],
      ['third', 'c'],
    ]);
  });

  it('uses defaults for missing and malformed optional parts', () => {
    const content = JSON.stringify({
      runs: [
        null,
        { results: 'none' },
        {
          tool: { driver: { name: 42 } },
          results: [
            null,
            {},
            {
              ruleId: 7,
              level: 'critical',
              kind: 3,
              message: { text: 5, arguments: 'x' },
              locations: [
                {
                  physicalLocation: {
                    artifactLocation: { uri: 1 },
                    region: { startLine: 0, endLine: 1.5, startColumn: '3', endColumn: -1 },
                  },
                },
              ],
              partialFingerprints: { valid: 'abc', number: 1, nested: { value: 'x' } },
            },
          ],
        },
      ],
    });

    expect(parseSarif(content, { fingerprints: ['valid', 'number', 'nested'] })).toEqual<SarifResult[]>([
      { tool: '', ...empty },
      { tool: '', ...empty },
      { tool: '', ...empty, partialFingerprints: { valid: 'abc' } },
    ]);
  });

  it('returns no results for a report without runs', () => {
    expect(parseSarif(JSON.stringify({ version: '2.1.0', runs: [] }))).toEqual([]);
  });

  it('fails for invalid JSON', () => {
    let error: unknown;
    try {
      parseSarif('{ "runs": [');
    } catch (error_) {
      error = error_;
    }
    expect(error).toBeInstanceOf(SarifError);
    expect(error).toHaveProperty('message', 'The SARIF report is no valid JSON.');
    expect((error as SarifError).cause).toBeInstanceOf(SyntaxError);
  });

  it.each(['null', '[]', '"report"', '42'])('fails for the JSON value %s that is no object', content => {
    expect(() => parseSarif(content)).toThrow(new SarifError('The SARIF report is no JSON object.'));
  });

  it.each(['{}', '{"runs":{}}', '{"runs":null}'])('fails for the report %s without a runs array', content => {
    expect(() => parseSarif(content)).toThrow(SarifError);
    expect(() => parseSarif(content)).toThrow('The SARIF report has no "runs" array.');
  });
});
