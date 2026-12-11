# SARIF

📦 [**`@simbo/sarif`**](https://npmjs.com/package/@simbo/sarif)

Read the results of a
[SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/sarif-v2.1.0-errata01-os-complete.html)
report, as written by scanners like Gitleaks, osv-scanner or CodeQL, into a
flat, typed list, for example to annotate or summarize the results in a CI job.

## Features

- One flat result per SARIF result, with tool, rule ID, level, message, file,
  region and partial fingerprints

- Levels by the rules of SARIF 2.1.0: the result level, `none` for results that
  are no failures, the default level of the rule, or `warning`

- Messages as plain text, also from message strings of the rule or the tool,
  with `{0}`-style placeholders replaced by the arguments

- Rules found by index or ID in the driver or in extensions of the tool

- Tolerant of missing or malformed optional parts; fails only if the report is
  no JSON object with a `runs` array

- Reads only the listed fields; code snippets, properties, fixes and code flows
  are left out

- No dependencies and no I/O; runs in Node.js and browsers

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/sarif` from the npm registry:

```bash
npm i @simbo/sarif
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_sarif/).

```ts
import { readFile } from 'node:fs/promises';

import { parseSarif } from '@simbo/sarif';

const results = parseSarif(await readFile('gitleaks.sarif', 'utf8'), {
  fingerprints: ['commitSha'],
});

for (const { tool, ruleId, level, message, file, startLine } of results) {
  console.log(
    `${level}: ${message} (${tool} ${ruleId ?? ''}) at ${file ?? '?'}:${startLine ?? 1}`,
  );
}
```

Each result has these fields:

| Field                      | Content                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------- |
| `tool`                     | `run.tool.driver.name`, or an empty string                                             |
| `ruleId`                   | `ruleId`, else `rule.id`                                                               |
| `level`                    | `'error'`, `'warning'`, `'note'` or `'none'`, with the defaults of SARIF 2.1.0 applied |
| `message`                  | The message as plain text, or an empty string                                          |
| `file`                     | The artifact URI of the first location, as given in the report                         |
| `startLine`, `endLine`     | The lines of the region of the first location, if given                                |
| `startColumn`, `endColumn` | The columns of the region of the first location, if given                              |
| `partialFingerprints`      | The partial fingerprints named in `fingerprints` with string values; empty by default  |

The file is not resolved: a relative URI is relative to its `uriBaseId`, such as
`%SRCROOT%`, or to the scanned directory. Region defaults, such as `endLine`
equal to `startLine`, are not filled in.

### Partial Fingerprints

No partial fingerprints are read by default. Some tools put personal data there:
Gitleaks, for example, adds the commit author, email and date next to the
commit. Name the fingerprints you need with the option `fingerprints`, such as
`['commitSha']` for Gitleaks or `['primaryLocationLineHash']` for CodeQL. Only
own string values are read; others are left out.

### Levels

Without `result.level`, a result whose `kind` is present and not `fail` has the
level `none`. Otherwise the level is the `defaultConfiguration.level` of the
rule, or `warning`. Configuration overrides of an invocation are not applied.

### Messages

The message is `message.text`, else the message string of `message.id` in the
`messageStrings` of the rule or the `globalMessageStrings` of the tool
component. Placeholders such as `{0}` are replaced by `message.arguments`, and
the escaped braces `{{` and `}}` are unescaped; a plain `message.text` without
arguments is returned as given. Markdown messages are not read.

### Errors

`parseSarif()` throws a `SarifError` if the report is no valid JSON, no JSON
object, or has no `runs` array. For invalid JSON, the `SyntaxError` is the
`cause`.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
