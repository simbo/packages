# @simbo/sarif

## 1.0.1

### Patch Changes

- 037a03f: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- a44f54b: Add package `@simbo/sarif` to read the results of a SARIF 2.1.0
  report into a flat, typed list.

  - `parseSarif()` returns one `SarifResult` per result of all runs, with tool,
    rule ID, level, message, file, region and partial fingerprints.
  - Partial fingerprints are read only when named in the option `fingerprints`,
    since tools such as Gitleaks put personal data there.
  - Levels follow SARIF 2.1.0: the result level, `none` for results whose kind
    is not `fail`, the default level of the rule, or `warning`.
  - Messages as plain text, also from message strings of the rule or the tool
    component, with `{0}`-style placeholders replaced by the arguments.
  - Rules are found by index or ID in the driver or in extensions of the tool.
  - Tolerant of missing optional parts; throws `SarifError` only for invalid
    JSON or a report that is no object with a `runs` array.
  - Reads only the listed fields; no dependencies, no I/O, runs in Node.js and
    browsers.
