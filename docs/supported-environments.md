# Supported Environments

The packages support the Node.js versions that Node.js itself still maintains
and the browsers that Baseline Widely Available covers. Every public workspace
declares where it runs, and a check makes sure that its configurations match.

## Node.js

Decided in [0005](decisions/0005-supported-nodejs-versions.md).

- `engines` in every `package.json` lists the release lines that Node.js still
  maintains, currently `^24.15.0 || >=26.0.0`.
- `@types/node` follows the lowest supported major, so code cannot use APIs that
  the oldest supported version lacks.
- `.nvmrc` holds the current Active LTS release. Development and all workflows
  use it; the workflows read it through `node-version-file`.

Dropping a release line is a breaking change for every published package.
[MAINTAINING.md](../MAINTAINING.md#nodejs-versions) describes when and how to
update these files.

## Browsers

Packages that run in browsers declare
`"browserslist": ["extends @simbo/browserslist-config"]` in their
`package.json`. The shared configuration covers the browsers of Baseline Widely
Available.

## ECMAScript

The presets of `@simbo/tsconfig` follow these environments: `lib` contains only
the APIs that all supported environments provide, and `target` is the highest
ECMAScript version whose syntax all of them support.
[MAINTAINING.md](../MAINTAINING.md#ecmascript-versions) describes how to check
and raise them.

## Targets

The target of a public workspace follows from its `package.json` and selects its
presets and configurations. Decided in
[0006](decisions/0006-targets-select-the-presets.md).

| Declares                       | Target      | Presets and configurations             |
| ------------------------------ | ----------- | -------------------------------------- |
| `engines.node`                 | `node`      | `node`, Vitest environment `node`      |
| `browserslist`                 | `browser`   | `browser`, `vite` or `vue`             |
| `engines.node`, `browserslist` | `universal` | `universal`, Vitest environment `node` |

The target check (`scripts/check-targets.js`) enforces:

- `tsconfig.json` and `tsconfig.build.json` extend the `@simbo/tsconfig` preset
  of the target; `browser` workspaces may extend `vite` or `vue` instead.
- `eslint.config.ts` uses only the configurations of `@simbo/eslint-config` for
  the target.
- A `browserslist` starts with `extends @simbo/browserslist-config`, optionally
  with a sub-path, and is declared in `package.json`, not in `.browserslistrc`.
- `browser` and `universal` workspaces declare `sideEffects`, so bundlers know
  which modules they may drop: `false` for plain modules, `true` or a list such
  as `["*.css"]` for packages that ship CSS.

Files that a workspace does not have are not checked.
