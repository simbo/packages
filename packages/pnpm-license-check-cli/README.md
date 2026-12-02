# pnpm License Check CLI

📦
[**`@simbo/pnpm-license-check-cli`**](https://npmjs.com/package/@simbo/pnpm-license-check-cli)

A CLI that checks the **licenses of the production dependencies** in pnpm
workspaces against a list of allowed SPDX licenses.

Uses
[`@simbo/pnpm-license-check`](https://npmjs.com/package/@simbo/pnpm-license-check)
as a library; see its README for how licenses and exceptions are evaluated.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and pnpm 12 or later on the `PATH`.

The licenses come from the installed modules, so run `pnpm install` first.

## Installation

Install `@simbo/pnpm-license-check-cli` from the npm registry:

```bash
npm i [-D|-g] @simbo/pnpm-license-check-cli
```

Alternatively, run it using `npx` or a similar tool:

```bash
npx @simbo/pnpm-license-check-cli
```

## Usage

Run the CLI anywhere in a repository. It checks from the monorepo root, or from
the current working directory if there is no monorepo:

```bash
pnpm-license-check [--config=<FILE>] [--filter=<FILTER>…]
```

| Option            | Description                                                                     |
| ----------------- | ------------------------------------------------------------------------------- |
| `--config`, `-c`  | A custom path to a YAML, JavaScript or TypeScript configuration file.           |
| `--filter`, `-f`  | A pnpm filter that selects the workspaces; can be repeated. Replaces `filters`. |
| `--help`, `-h`    | Shows the help.                                                                 |
| `--version`, `-v` | Shows the version.                                                              |

The exit code is `0` if all licenses are allowed, `1` if there are violations or
stale exceptions, and `2` on errors, such as an invalid configuration, a filter
without matches or a failing pnpm command.

The report lists all violations and stale exceptions:

```text
✖ 2 license violations:
  copyleft-lib@3.0.0 GPL-3.0-only (not allowed)
  custom-lib@1.4.2 SEE LICENSE IN LICENSE.md (not a valid SPDX expression)
✖ 1 stale exception:
  removed-lib@^1.0.0 (matches no package: Licensed under MIT in its README.)
```

If all licenses are allowed, it shows the number of package versions per
license:

```text
  328  MIT
   23  ISC
   19  Apache-2.0
✔ All 370 package versions have allowed licenses.
```

### Configuration File

Create `pnpm-license-check.config.yml` (or `.yaml`, `.ts`, `.js`) in the root of
the repository, or provide a custom one using `--config=<FILE>`. A configuration
is required:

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

In TypeScript, `defineConfig()` adds type checking:

```ts
import { defineConfig } from '@simbo/pnpm-license-check-cli';

export default defineConfig({
  filters: ['./packages/*'],
  allow: ['Apache-2.0', 'ISC', 'MIT'],
  exceptions: [
    {
      name: 'some-package',
      range: '^2.0.0',
      reason: 'Licensed under MIT in its README.',
    },
  ],
});
```

Without filters, pnpm runs without `--filter` in the root.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
