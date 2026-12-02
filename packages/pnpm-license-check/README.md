# pnpm License Check

📦
[**`@simbo/pnpm-license-check`**](https://npmjs.com/package/@simbo/pnpm-license-check)

A utility library that checks the **licenses of the production dependencies** in
pnpm workspaces against a list of allowed
[SPDX licenses](https://spdx.org/licenses/). It reads them with
`pnpm licenses list --json` and evaluates SPDX expressions with
[`spdx-satisfies`](https://github.com/jslicense/spdx-satisfies.js).

See
[@simbo/pnpm-license-check-cli](https://npmjs.com/package/@simbo/pnpm-license-check-cli)
for the corresponding CLI.

## Features

- Reads the licenses from pnpm, without its own dependency tree or reading
  `node_modules`

- Checks every version of every package by its own `license` field

- Evaluates SPDX expressions: `OR` needs one allowed alternative, `AND` needs
  all parts to be allowed, `WITH` needs the exact combination to be allowed

- Treats missing and invalid licenses, such as `Unknown`, `UNLICENSED` or
  `SEE LICENSE IN LICENSE.md`, as violations

- Allows single packages by name and semver range with a reason, and reports
  exceptions that are no longer needed

- Reports all violations at once

- Loads the allowed licenses, filters and exceptions from a YAML configuration
  file, the same that the CLI reads

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and pnpm 12 or later on the `PATH`.

The licenses come from the installed modules. Without them, pnpm reports
`Unknown` for every package, so run `pnpm install` first.

## Installation

Install `@simbo/pnpm-license-check` from the npm registry:

```bash
npm i [-D] @simbo/pnpm-license-check
```

## Usage

[`pnpmLicensesList()`](https://simbo.de/packages/functions/_simbo_pnpm-license-check.pnpmLicensesList/)
runs pnpm and returns the validated report,
[`checkLicenses()`](https://simbo.de/packages/functions/_simbo_pnpm-license-check.checkLicenses/)
checks it without side effects:

```ts
import { checkLicenses, pnpmLicensesList } from '@simbo/pnpm-license-check';

const report = await pnpmLicensesList({ filters: ['./packages/*'] });

const { passed, violations, staleExceptions } = checkLicenses(report, {
  allow: ['MIT', 'ISC', 'Apache-2.0'],
  exceptions: [
    {
      name: 'some-package',
      range: '^2.0.0',
      reason: 'Licensed under MIT in its README.',
    },
  ],
});

for (const { name, version, license, reason } of violations) {
  console.log(`${name}@${version}: ${license} (${reason})`);
}
```

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_pnpm-license-check/).

### Configuration File

[`loadConfig()`](https://simbo.de/packages/functions/_simbo_pnpm-license-check.loadConfig/)
loads `pnpm-license-check.config.yml` (or `.yaml`) from `cwd`, or a YAML file
given with `file`, relative to `cwd`, whatever the case of its extension. It
validates the content with `configSchema`:

| Option       | Description                                                                |
| ------------ | -------------------------------------------------------------------------- |
| `allow`      | The allowed SPDX identifiers; required.                                    |
| `filters`    | The pnpm filters that select the workspaces; each must match one at least. |
| `exceptions` | Packages that are allowed regardless of their license.                     |

```yaml
filters:
  - ./packages/*
allow:
  - Apache-2.0
  - ISC
  - MIT
exceptions:
  - name: some-package
    range: ^2.0.0
    reason: Licensed under MIT in its README.
```

```ts
import {
  checkLicenses,
  loadConfig,
  pnpmLicensesList,
} from '@simbo/pnpm-license-check';

const { config } = await loadConfig();
const { filters, ...options } = config;

const result = checkLicenses(await pnpmLicensesList({ filters }), options);
```

It throws a `ConfigError` from
[`@simbo/yaml-config`](https://npmjs.com/package/@simbo/yaml-config) with the
`path` of the file if there is no configuration file, if `file` is not a `.yml`
or `.yaml` file or does not exist, or if the file cannot be read, parsed or
validated; the error from reading, parsing or validation is its `cause`.

### Listing the Licenses

`pnpmLicensesList()` runs `pnpm licenses list --json --prod` in `cwd`, with one
`--filter` per filter. Set `prod: false` to include development dependencies.

pnpm silently lists nothing for a filter without matches, so each filter must
match at least one workspace; for an exclusion such as `!./packages/a`, the
excluded workspaces must exist. pnpm does not list workspace packages
(`workspace:*`).

`parseLicensesReport()` validates output that was read elsewhere, such as from a
file.

### Allowed Licenses

`allow` takes SPDX identifiers such as `MIT` or `Apache-2.0`, or an identifier
with an exception such as `GPL-2.0-only WITH Classpath-exception-2.0`. `AND` and
`OR` expressions are not allowed in the list.

| License of a package          | Passes if                                  |
| ----------------------------- | ------------------------------------------ |
| `MIT`                         | `MIT` is allowed                           |
| `(MIT OR CC0-1.0)`            | `MIT` or `CC0-1.0` is allowed              |
| `(MIT AND CC-BY-3.0)`         | `MIT` and `CC-BY-3.0` are allowed          |
| `GPL-2.0-only WITH …`         | exactly this expression is allowed         |
| `Unknown`                     | never (`unknown`)                          |
| `UNLICENSED`, `SEE LICENSE …` | never, not a valid SPDX expression         |
| `mit`                         | never, SPDX identifiers are case-sensitive |

### Exceptions

An exception allows the versions of a package in a semver `range`, prereleases
included, regardless of their license. It requires a `reason`. Versions that are
not semver versions, such as local `file:` dependencies, never match.

An exception that matches no package, or only packages whose licenses are
allowed anyway, is reported in `staleExceptions` and fails the check.

### Result

| Property          | Content                                                      |
| ----------------- | ------------------------------------------------------------ |
| `passed`          | Whether there are neither violations nor stale exceptions    |
| `packages`        | All package versions with their status                       |
| `violations`      | The package versions whose licenses are not allowed          |
| `staleExceptions` | The exceptions that match no package or only allowed ones    |
| `summary`         | The number of package versions per license                   |
| `unknown`         | The number of package versions without a license (`Unknown`) |

Errors of pnpm, filters without matches and unexpected output are thrown as
`PnpmError`.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
