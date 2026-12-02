# Exceptions

The places where the repository deviates from its own rules, each with its
reason. An exception stays only as long as its reason holds. Exceptions in
maintenance, such as an accepted security finding, need an expiry date and are
recorded in [MAINTAINING.md](../MAINTAINING.md#exceptions) next to the rule they
affect.

## Build Output of `css-reset-and-normalize`

**Rule:** the build writes to `dist/`.

**Exception:** `css-reset-and-normalize` writes its build output to `css/` and
`scss/`, and the root `.gitignore` lists both folders.

**Reason:** the paths are public API. CDN URLs, Sass load paths, and direct file
paths resolve through the path in the archive, not through `exports`. Moving the
files would be a major release. See
[0010](decisions/0010-css-reset-and-normalize-keeps-its-paths.md).

## The Packages List CLI in the Root

**Rule:** the root adds only `config` packages as development dependencies.

**Exception:** the root runs `@simbo/monorepo-packages-list-cli`, a `cli`
package, to write `PACKAGES.md` and the package count in `README.md`.

**Reason:** it uses the CLI from its build output without declaring it, so the
layer rules stay intact; the Turbo root tasks build it first. See
[architecture](architecture.md#the-root).

## JSON Import Mocks of `@simbo/eslint-config`

**Rule:** Prettier formats every tracked file.

**Exception:** `.prettierignore` lists
`packages/eslint-config/mocks/json-imports.*`.

**Reason:** a runtime test lints these files and needs their separate and quoted
JSON imports, which Prettier would rewrite.

## Maintenance Exceptions

[MAINTAINING.md](../MAINTAINING.md) records the current exceptions in
maintenance next to their rules, such as an accepted security alert in
[Security Alerts](../MAINTAINING.md#security-alerts), each with its expiry date.
