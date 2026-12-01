# Ignores

Generated files and build output are ignored in the root `.gitignore`, because
that is the one file that Git and Prettier both read. Ignore files in workspaces
have no effect on the repository checks. Decided in
[0009](decisions/0009-ignores-in-the-root-gitignore.md).

## How the Tools Find Ignores

| Tool     | Reads                                                                 | Consequence                                                                                        |
| -------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Git      | every `.gitignore`                                                    | Would also honor a `.gitignore` in a workspace.                                                    |
| Prettier | `.gitignore` and `.prettierignore` in the working directory, the root | Runs once from the root and ignores ignore files in workspaces.                                    |
| CSpell   | `cspell.yml` and its import `@simbo/cspell-config`                    | Checks only Markdown and text files and skips `dist/`, `build/`, `coverage/`, and similar folders. |
| ESLint   | `globalIgnores` in each `eslint.config.ts`                            | Each configuration lints only its own workspace.                                                   |
| Turbo    | the `outputs` of each task                                            | Not an ignore: only declared outputs are cached and restored.                                      |

`.prettierignore` contains the entries of `.gitignore` automatically; it adds
only files that Git tracks but Prettier must not touch, such as
`pnpm-lock.yaml`.

## Where an Ignore Belongs

- **Build output and generated files** go into the root `.gitignore`. A pattern
  without a leading slash, such as `dist/`, covers every workspace. Output in
  other folders needs an anchored entry, such as
  `/packages/css-reset-and-normalize/css/`.
- **Tracked files that Prettier must leave alone** go into `.prettierignore`,
  with a comment that explains why.
- **Markdown that CSpell must skip** goes into `ignorePaths` of `cspell.yml`,
  such as the agent handoffs in `.handoffs/`.
- **A `.gitignore` in a workspace** is not enough: Git would ignore the files,
  but Prettier would still check them, and the exception would only move into
  `.prettierignore`.

## Current Entries

The root `.gitignore` groups its entries:

- dependencies and build output: `node_modules/`, `.turbo/`, `dist/`,
  `coverage/`, and the `css/` and `scss/` folders of `css-reset-and-normalize`
  (see [0010](decisions/0010-css-reset-and-normalize-keeps-its-paths.md));
- agent handoffs in `/.handoffs`;
- editor settings, except the shared ones in `.vscode/`;
- logs, scan results, and system files.
