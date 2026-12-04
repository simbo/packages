# Changesets Utils

📦
[**`@simbo/changesets-utils`**](https://npmjs.com/package/@simbo/changesets-utils)

Read changesets, their release plan, and the packages that require changesets,
with the rules of [Changesets](https://github.com/changesets/changesets).

The functions compose the official `@changesets/*` libraries instead of
reimplementing their rules, and need neither the Changesets CLI nor network
access: only the files of the repository and its Git history. They suit GitHub
Actions, command line tools, and Git hooks.

## Features

- `readChangesetFiles()` reads the changeset files, optionally only those added
  or changed since a Git ref

- `getChangesetStatus()` checks all changesets, the configuration, and the pre
  mode state, and assembles the release plan, collecting every problem with its
  file instead of stopping at the first

- `getReleasePlan()` returns the packages that `changeset version` would release
  and the changeset files it would consume

- `getPackagesRequiringChangesets()` returns the changed packages that
  Changesets would version, with the files that make them count as changed

- A shallow clone without the merge base fails with a `MissingHistoryError` that
  names the missing history

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git on the `PATH`.

The rules are those of the `@changesets/*` libraries that this package depends
on, the libraries of `@changesets/cli` 3. They read the configuration of
Changesets 3 (`@changesets/config` 4) and also accept the configurations of
Changesets 2 with the `$schema` of `@changesets/config` 3.

## Installation

Install `@simbo/changesets-utils` from the npm registry:

```bash
npm i @simbo/changesets-utils
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_changesets-utils/).

Every function takes `cwd`, a directory inside the repository. The root with
`.changeset/` is found from there, as the Changesets CLI does. Paths in the
results are relative to that root, with `/` as separator. The changeset status
and the release plan return the root as the absolute path `rootDir`, for example
to make their paths relative to another directory. All functions read the
working tree, not `HEAD`; run them right after the checkout.

### Changeset Files

```ts
import { readChangesetFiles } from '@simbo/changesets-utils';

const files = await readChangesetFiles({ cwd: '/path/to/repo' });
// [{ id: 'brave-cats-dance', file: '.changeset/brave-cats-dance.md',
//    summary: 'Add a feature.', releases: [{ name: 'my-pkg', type: 'minor' }] }]

const added = await readChangesetFiles({ since: 'origin/main' });
```

`@changesets/read` decides what counts as a changeset: Markdown files in
`.changeset/` and `.changeset/pre/`, except dotfiles, `README.md` in any case,
`AGENTS.md`, `CLAUDE.md`, and `GEMINI.md`. With `since`, only changesets added
or changed since the merge base of `HEAD` and the ref count, which is what a
pull request adds. An invalid changeset makes the function throw.

### Changeset Status

```ts
import { getChangesetStatus } from '@simbo/changesets-utils';

const status = await getChangesetStatus({ since: 'origin/main' });

if (status.problems.length > 0) {
  for (const { file, message } of status.problems) console.error(file, message);
}
if (!status.releasing) {
  console.log('The changesets release nothing.');
}
```

| Field       | Content                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| `rootDir`   | The absolute path of the root with `.changeset/`; all paths are relative to it.                      |
| `files`     | The changeset files, also invalid ones; with `since`, only those added or changed.                   |
| `problems`  | Every problem as `{ file, message }`: changesets, `config.json`, and `pre.json`.                     |
| `releases`  | The packages to release: `name`, `dir`, `type`, `oldVersion`, `newVersion`, `private`, `changesets`. |
| `releasing` | Whether at least one package would be released.                                                      |
| `pending`   | The changeset files that `changeset version` would consume.                                          |

The status follows `changeset status`:

- Problems cover all changesets, also those that `since` leaves out, because one
  broken file breaks the release. They are parse errors, such as an empty file,
  missing front matter, invalid YAML, or an unknown version type, and release
  plan errors, such as a changeset for a package that is not in the workspace or
  a mixed changeset of ignored and other packages.
- Releases, `releasing`, and `pending` cover the valid changesets, with `since`
  only those added or changed. Without a valid configuration, nothing is
  planned.
- An empty changeset (`---` twice) is valid and releases nothing, but it is
  pending, because `changeset version` deletes it.
- Packages that `ignore` lists, and private packages unless
  `privatePackages.version` is set, are not released. Changesets that name them
  stay in `.changeset/` and are not pending.
- In pre mode, the changesets of earlier pre releases in `.changeset/pre/` are
  left out of the plan, as Changesets does.

Use `pending` to tell whether a branch still has unreleased changesets: a
changeset of an ignored package is never consumed and would otherwise count as
unreleased forever.

### Release Plan

```ts
import {
  getReleasePlan,
  InvalidChangesetsError,
} from '@simbo/changesets-utils';

try {
  const { releases, pending } = await getReleasePlan();
} catch (error) {
  if (error instanceof InvalidChangesetsError) {
    console.error(error.problems);
  }
  throw error;
}
```

`getReleasePlan()` plans all changesets like `getChangesetStatus()` without
`since` and returns `rootDir`, `releases`, and `pending`, but throws an
`InvalidChangesetsError` with all problems and `rootDir` if there are any.

### Packages Requiring Changesets

```ts
import { getPackagesRequiringChangesets } from '@simbo/changesets-utils';

const packages = await getPackagesRequiringChangesets({ base: 'origin/main' });
// [{ name: 'my-pkg', dir: 'packages/my-pkg', files: ['packages/my-pkg/src/index.ts'] }]
```

The packages follow the rule of `changeset status`: the packages with changes
between the merge base of `HEAD` and `base` and the working tree that match
`changedFilePatterns`, without the packages that `ignore` or
`privatePackages.version` skip. Whether they really require a changeset, for
example for pull requests of bots, is up to the caller.

`changedFilePatterns` in `.changeset/config.json` is the only source of
exemptions:

- The default `["**"]` never matches dotfiles, so `.github/**` never counts.
- In a monorepo, root files belong to no package and never count.
- A single package repository excludes tooling paths with negations, such as
  `["**", "!**/*.test.ts", "!scripts/**"]`. The patterns apply in order, so a
  later positive pattern includes a path again. Every path that the patterns do
  not exclude counts, also `package.json` and lockfiles.

`files` lists the changed files of a package that match the patterns, so that a
check can name why a changeset is needed.

Like `changeset status`, files in directories whose names start with two dots,
such as `..config/`, never make a package count as changed. They still appear in
`files` of a package that counts as changed for other reasons. The default
`["**"]` never matches them anyway, as they are dotfiles. See
[simbo/packages#125](https://github.com/simbo/packages/issues/125).

### Errors

| Error                    | Thrown when                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `MissingHistoryError`    | The clone is shallow and lacks the ref or the merge base; `ref` names the ref.      |
| `InvalidChangesetsError` | `getReleasePlan()` finds problems, or the configuration is invalid; see `problems`. |
| `Error`                  | `.changeset/` or the packages cannot be read, or a ref is unknown.                  |

In GitHub Actions, fetch the full history for refs such as `origin/main`:

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
