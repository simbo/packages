# Maintaining

Runbooks for recurring maintenance. Each runbook links the documents that hold
the details instead of repeating them. `main` accepts changes only through
squash-merged pull requests. Run `pnpm run preflight` before opening or merging
a pull request and fix what it reports.

## GitHub Actions Updates

Dependabot checks the actions in `.github/workflows/` daily (see
`.github/dependabot.yml`). Updates of `simbo-actions/*` arrive grouped and
without cooldown; all other actions arrive as one pull request each after a
cooldown of 7 days.

1. Read the release notes and changelogs of every version between the old and
   the new one, not only the latest.
2. Look for changes that affect the workflows: a new Node.js runtime of the
   action, removed or renamed inputs and outputs, changed defaults, and changed
   permissions or token handling.
3. Check that the pinned commit SHA belongs to the tag in the version comment
   and that the action is still published by the same owner.
4. Make sure all checks of the pull request pass. Dependabot pull requests that
   only change `.github/workflows/` need no changeset.
5. Merge one update at a time and confirm that the next run of each affected
   workflow passes.

## npm Dependency Updates

1. Update in steps, from the safest to the riskiest:

   ```bash
   pnpm run ncu:patch
   pnpm run ncu:minor
   pnpm run ncu:latest
   ```

   `ncu:latest` skips `@types/node` and `typescript`; update them only as
   described in [Node.js Versions](#nodejs-versions).

2. For every major update, read the release notes and adapt the code and the
   configurations to the changes. After a major update of `typescript`, check
   that `attw` in `check:pack` still reads the declarations: it runs its own
   TypeScript 5.6, which may not parse syntax of newer versions.
3. Run `pnpm install`, then `pnpm update -r` to resolve all dependencies in the
   lockfile, transitive ones included, to the newest versions within their
   ranges. The `ncu` scripts change only the ranges in the `package.json` files,
   and `pnpm install` keeps every locked version that still satisfies its range.
4. Run `pnpm audit`. Fix what an update can fix; assess the rest as described in
   [Security Alerts](#security-alerts).
5. Run `pnpm run preflight`.
6. Write changesets as described in "Writing Changesets" in
   [README.md](README.md): a package changeset for runtime dependencies of a
   published package, a `packages-changelog` changeset for development
   dependencies and for updates that change only the lockfile.

## Security Alerts

Dependabot security updates try to fix vulnerable npm dependencies in the
lockfile. When no update is possible because a dependent pins the vulnerable
range, assess the risk, record an exception below, and dismiss the alert on
GitHub with the same reason.

- `minimatch` 10
  ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)) is
  accepted until 2026-12-31. `typedoc` 0.28.20 requires `^10.2.5` and uses
  `matchOne()`, which minimatch 11 removes, so an override would break the docs.
  Here it only runs in linting and the docs build, with glob patterns from this
  repository's configuration. The same holds for
  [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4),
  which affects only `minimatch.escape()`; neither `typedoc` nor
  `typescript-eslint` calls it, and minimatch 10 has no fixed release. Remove
  the exception when `typedoc` supports minimatch 11 and `typescript-eslint` is
  updated to 8.73.0 or newer.

CodeQL code scanning reports findings in the code itself, test code included.
The workflow `codeql.yml` runs the scans; keep the default setup of code
scanning off, since GitHub rejects the results of a workflow while it is on. It
scans pull requests when they are ready for review, every commit on `main`
without unreleased changesets once its checks pass, and `main` every week. A
commit whose checks fail or whose release fails is not scanned before the next
of these scans. Fix findings in the code where possible; the next scan of `main`
closes the alert. Dismiss an alert only with an exception recorded in this
section and the same reason on GitHub.

- `js/second-order-command-line-injection` in `@simbo/exec-file`,
  `@simbo/git-exec` and in packages whose purpose is to run Git with arguments
  of their callers, such as a test fixture built on it, is accepted until
  2027-11-27. Running a program or Git with the arguments the caller chooses is
  what these packages are for. They use `execFile` without a shell, and a list
  of forbidden options would be incomplete and block legitimate calls. Their
  READMEs tell callers to pass untrusted values only after `--end-of-options` or
  `--`. Review the exception by its date, and dismiss each alert as "Won't fix"
  with this reason.

## Dependency Licenses

`pnpm run check:licenses` checks the licenses of the production dependencies of
all packages in `packages/` against `allow` in `pnpm-license-check.config.yml`.
It runs in `preflight` and in the Checks workflow. When it fails:

1. If it reports packages without a license, run `pnpm install`: pnpm reports
   `Unknown` for modules that are not installed.
2. Check the license of each reported package in its repository.
3. Replace the dependency, add its license to `allow`, or add an exception to
   `exceptions` with the package name, a semver range and the reason, as
   described in [Exceptions](#exceptions). A new license or exception needs the
   approval of the owner.
4. Remove the exceptions that the check reports as stale.

## Node.js Versions

Check the [Node.js release schedule](https://github.com/nodejs/Release) when a
release line starts or reaches its end of life. `pnpm run platform-check`
compares `engines`, `@types/node` and `.nvmrc` with the schedule; record a
release line that is dropped early in `droppedNodeLines` of
`platform-check.config.yml` with the reason.

- `engines` in every `package.json` lists the release lines that Node.js still
  maintains. Dropping a line is a breaking change for every published package.
- `@types/node` follows the lowest supported major.
- `.nvmrc` holds the current Active LTS release. The workflows read it through
  `node-version-file`.
- Update the requirements in [README.md](README.md) together with these files.

## ECMAScript Versions

The `@simbo/tsconfig` presets follow the environments the packages support:
Node.js as in [Node.js Versions](#nodejs-versions), browsers as in
`@simbo/browserslist-config` (Baseline Widely Available). Check them when a
Node.js release line reaches its end of life and at least once a year:
`pnpm run platform-check` compares them with the current data and reports what
to raise or lower.

- `lib` of `node` contains the APIs of the lowest supported Node.js version.
  `lib` of `browser` contains the TypeScript sub-libs, such as `ES2024.Promise`,
  whose APIs are all Baseline Widely Available. `universal` uses the libs of
  `browser`; browsers must never be ahead of Node.js.
- `target` is the highest ECMAScript version whose syntax all supported
  environments support.
- `resolveJsonModule` is enabled where all supported environments support
  standard JSON modules.
- Check browser support in
  [web-features](https://web-platform-dx.github.io/web-features/) at the level
  of the single features, not the feature groups; check Node.js support in
  [MDN browser-compat-data](https://github.com/mdn/browser-compat-data).
- Raising `lib` or `target` is a minor change; lowering them or removing a lib
  is a breaking change.

## Pull Requests from Contributors

1. Review the changes before approving the workflow runs of a pull request from
   a fork.
2. Check that the pull request follows the commit and changeset rules, and add a
   missing changeset if the contributor agrees.
3. Make sure all checks pass before merging.

## Releases and npm Publishing

Releases run automatically when changesets reach `main`; see "Releases" in
[README.md](README.md). For first publishes, trusted publishing and retries, see
[NPM_PUBLISHING.md](NPM_PUBLISHING.md).

After a release, confirm that the Release, GitHub Release and Publish workflows
passed for every bumped package, and the Docs workflow for a release of
`packages-typedocs`. Retry a failed Release run with "Re-run"; a run started by
hand is skipped. Docs can also be run by hand with a version.

While `main` has unreleased changesets, every pull request fails "Base Must Be
Released". Wait for the release commit and update the branch. If the release
cannot finish, re-run it; if `main` itself needs a fix first, merge the fix with
"Merge without waiting for requirements", accepting that it is released together
with the pending changesets.

## Spelling Findings

`@simbo/cspell-config` is meant to be a useful spelling configuration for all
projects that use it, in and outside this repository. It imports the
dictionaries of `@simbo/cspell-dictionaries`, which should know ordinary English
words and widespread technical terms and abbreviations. When CSpell flags one,
add it to the dictionaries instead of rewording the text. The same applies to
such words that users of the configuration report.

- First check with `pnpm exec cspell trace --all <word>` whether a dictionary
  that comes with CSpell knows it. If one of them fits all projects, enable it
  in `cspell-ext.json` of `@simbo/cspell-dictionaries` instead of adding words.
- Otherwise add it to `@simbo/cspell-dictionaries` in natural sort order: names
  of people, products, fonts, and packages to `dictionaries/names.txt`, ordinary
  words and technical terms to `dictionaries/terms.txt`, abbreviations to
  `dictionaries/abbreviations.txt`. Its tests check the order and that no word
  is in two files.
- Add a minor changeset for `@simbo/cspell-dictionaries` in the same pull
  request; its release ships the word. `@simbo/cspell-config` depends on it with
  an exact version, so the release also bumps the configuration.
- Only words that make no sense in any other project stay in the configuration
  of that project, such as the `words` of `cspell.yml`. That should be rare.
- Fix real typos, and use inline code for identifiers in prose.

## Adding a Package

A new package starts from an existing one of the same kind: a package with
TypeScript sources from a recent one such as `packages/git-exec/`, a
configuration without a build from `packages/tsconfig/` or
`packages/browserslist-config/`.

1. Choose the workspace folder `packages/<name>/` for `@simbo/<name>`, the Turbo
   layer tag (see "Checks" in [README.md](README.md)) and where the package
   runs: Node.js, browsers or both. The environment selects the `node`,
   `browser` or `universal` presets of `@simbo/tsconfig` and
   `@simbo/eslint-config`.

2. Create the files:

   | File                                   | Content                                                                                |
   | -------------------------------------- | -------------------------------------------------------------------------------------- |
   | `LICENSE.md`                           | MIT with the year the package is created; the year never changes afterwards.           |
   | `README.md`                            | See the structure below.                                                               |
   | `package.json`                         | See the fields below.                                                                  |
   | `turbo.json`                           | `"extends": ["//"]` and exactly one layer tag.                                         |
   | `tsconfig.json`, `tsconfig.build.json` | The preset for the environment; `tsconfig.build.json` only for packages with a build.  |
   | `eslint.config.ts`, `vitest.config.ts` | The configuration for the environment.                                                 |
   | `src/`                                 | Sources with their tests next to them; `tests/` only for combined behavior or helpers. |

   Do not create `CHANGELOG.md`; the release writes it.

3. Fill `package.json`:
   - `name`, `description` (it also appears in the packages list) and
     `keywords`.
   - `version` `0.0.0`, so the first release with a major changeset is 1.0.0.
   - `author`, `license`, `homepage`, `repository` with `directory`, and `bugs`
     as in the other packages.
   - `engines` as described in "Node.js Versions" for packages that run in
     Node.js, followed by
     `"browserslist": ["extends @simbo/browserslist-config"]` for packages that
     run in browsers.
   - `"type": "module"`, followed by `sideEffects` for packages that run in
     browsers (`false`, or the CSS files a package ships), and `exports`.
   - `files` with `CHANGELOG.md`, `LICENSE.md`, `README.md` and the build
     output.
   - The scripts of the template, including `check:pack`, and the shared
     configurations as `workspace:*` development dependencies, next to the tools
     the scripts run, such as `publint` and `@arethetypeswrong/cli` for
     `check:pack`.

4. Structure `README.md` like the other packages:
   1. The title and a line with the npm link.
   2. One paragraph on what the package does.
   3. Optionally "Features".
   4. "Requirements" with the supported Node.js versions.
   5. "Installation".
   6. "Usage", with subsections such as options and errors where needed.
   7. "License" with a link to `https://simbo.mit-license.org/<year>/`, using
      the year of `LICENSE.md`.

5. Integrate the workspace:
   - Run `pnpm install` and `pnpm run packages-list`.
   - Add the package as a `workspace:*` dependency of `sites/packages-typedocs`.
     The site documents exactly its dependencies, builds them first, and
     releases a new version with each of their releases; the packages list links
     their documentation. A package without a TypeScript API, such as a JSON
     configuration, is instead added to `UNDOCUMENTED_PACKAGES` in
     `sites/packages-typedocs/typedoc.config.test.js`, which fails if neither is
     done.
   - Handle spelling findings as described in "Spelling Findings".
   - Add a major changeset that starts with ``Add package `@simbo/<name>` `` and
     lists the main features, as described in "Writing Changesets" in
     [README.md](README.md).

6. After the merge, publish the first version and set up trusted publishing as
   described in [NPM_PUBLISHING.md](NPM_PUBLISHING.md). Validate publishing from
   CI with the next real patch.

## Deprecating a Package

A deprecated package gets a final release with a deprecation notice and is then
removed from the monorepo. This takes two pull requests: `changeset version`
fails for changesets of a package that no longer exists, and the final release
must be built from a tag that still contains it.

1. Find internal users and replace them, including development dependencies,
   configurations and examples in other packages:

   ```bash
   git grep -n '<package-name>' -- ':!packages/<workspace>/' ':!pnpm-lock.yaml'
   ```

   Ignore the generated `PACKAGES.md`. A replacement that changes a published
   package needs its own package changeset.

2. Open the first pull request for the final release of the package:
   - Add a deprecation notice with the replacement and a migration example to
     the top of its `README.md`, and replace the API documentation link: the
     TypeDoc pages of the package disappear with the removal.
   - Mark its public functions as `@deprecated` in JSDoc, and disable
     `@typescript-eslint/no-deprecated` in their tests.
   - Start the `description` in `package.json` with `Deprecated:`.
   - Point `homepage` in `package.json` and the repository links in its
     `README.md` to the tag of the final release
     (`tree/<package-name>/v<version>`), because `main` will no longer contain
     the package.
   - Add a patch changeset for the package that names the replacement, as
     described in "Writing Changesets" in [README.md](README.md).

3. After the merge, confirm that the Release, GitHub Release and Publish
   workflows passed and that npm serves the final version:

   ```bash
   npm view <package-name> version
   ```

4. The owner deprecates all published versions on npm and removes the trusted
   publisher of the package in its npm settings (see
   [NPM_PUBLISHING.md](NPM_PUBLISHING.md)):

   ```bash
   npm deprecate '<package-name>' '<message with the replacement>'
   ```

5. Open the second pull request to remove the workspace:
   - Make sure that no pending changeset in `.changeset/` names the package.
   - Remove the package from the dependencies of `sites/packages-typedocs`, or
     from `UNDOCUMENTED_PACKAGES` in its test.
   - Delete `packages/<workspace>/` and update the lockfile. Remove the
     workspace state first, otherwise `pnpm install` reports "Already up to
     date" and keeps the importer of the deleted workspace, which
     `--frozen-lockfile` does not detect:

     ```bash
     rm -rf packages/<workspace> node_modules/.pnpm-workspace-state*.json
     pnpm install
     git grep -n 'packages/<workspace>:' -- pnpm-lock.yaml
     ```

     The last command must find nothing.

   - Run `pnpm run packages-list` to update `PACKAGES.md` and the package count
     in [README.md](README.md).
   - Add a changeset for the private `packages-changelog` package.

   The Turbo layer tag, the boundaries check, Vitest and the release scripts
   find workspaces through the workspace patterns, TypeDoc through the
   `packages/*` glob; none of them needs a change. Search the root
   configurations and `.github/` for the workspace name to be sure.

6. Keep the tags `<package-name>/v*` and their GitHub releases. They document
   the published versions, and the publish workflow needs them for retries.
   After the merge, confirm that the release of `packages-typedocs` and the Docs
   workflow removed the TypeDoc pages of the package.

## Exceptions

An exception to a rule, such as an ignored finding or a held back dependency,
needs a reason and an expiry date. Record it next to the rule it affects, as
done for `minimatch` in [Security Alerts](#security-alerts), and remove it when
it expires.
