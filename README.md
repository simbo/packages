# 📦 Simbo's Packages

> A monorepo for my npm packages.

## Packages

<!-- PACKAGES -->

There are currently _**62**_ packages managed in this repository.

<!-- /PACKAGES -->

See the [`PACKAGES.md`](https://github.com/simbo/packages/blob/main/PACKAGES.md)
for a comprehensive list of all packages.

## Package Requirements

All packages require Node.js `^24.15.0 || >=26.0.0`. Node.js 22 is no longer
supported. See individual package READMEs for peer dependencies and
configuration requirements.

## Development

### Requirements

- a linux-based operating system
- Node.js 26.13.1 (see `.nvmrc`) via [nvm](https://github.com/nvm-sh/nvm)
- [pnpm](https://pnpm.io/) 12 (see `packageManager` in `package.json` for the
  exact version)

### Setup

```bash
git clone git@github.com:simbo/packages.git
cd packages
nvm install
pnpm install
pnpm run each:build
```

### Toolset

- Repository Management
  - [pnpm](https://pnpm.io/)
  - [Turborepo](https://turbo.build/)
  - [Changesets](https://github.com/changesets/changesets#readme)
  - [Commitlint](https://commitlint.js.org/)

- Documentation
  - [TypeDoc](https://typedoc.org/)

- Testing and Quality Control
  - [Vitest](https://vitest.dev/)
  - [ESLint](https://eslint.org/)
  - [Prettier](https://prettier.io/)
  - [CSpell](https://cspell.org/)

### Usage

#### Building

```bash
# build all packages
pnpm run each:build

# build a package
pnpm run each:build --filter=<TURBO_SELECTOR>
```

#### Dependencies

```bash
# install dependencies for all workspaces
pnpm install

# add a dependency to a workspace
pnpm add --filter=<PNPM_SELECTOR> [-D] <DEPENDENCY>

# remove a dependency from a workspace
pnpm remove --filter=<PNPM_SELECTOR> <DEPENDENCY>

# interactively update dependency versions
pnpm update --recursive --interactive --latest
```

#### Tests

```bash
# run all tests for all packages
pnpm run test
# or for a specific package
pnpm run --filter=<PNPM_SELECTOR> test

# run tests in watch mode
pnpm run [--filter=<PNPM_SELECTOR>] test:watch

# run tests in ui mode
pnpm run [--filter=<PNPM_SELECTOR>] test:ui

# run repository helper script tests
pnpm run test --project scripts
```

Vitest 5 clears mock call history before each test. Coverage includes all source
files selected by `coverage.include`, including untested files. To open the test
UI, use the URL containing the authentication token printed by Vitest.

#### Checks

```bash
# run all possible checks, builds, and tests
pnpm run preflight

# run checks for all packages
pnpm run each:check

# run repository-level checks
pnpm run check

# prettier (formats the whole repository)
# needs the build of @simbo/prettier-config, which the install runs
pnpm run check:format
pnpm run fix:format

# eslint
pnpm run [--filter=<PNPM_SELECTOR>] check:eslint
pnpm run [--filter=<PNPM_SELECTOR>] fix:eslint

# cspell (needs the build of @simbo/cspell-config, which the install runs)
pnpm run check:spelling

# types
pnpm run [--filter=<PNPM_SELECTOR>] check:types

# package archives (after the build)
pnpm run [--filter=<PNPM_SELECTOR>] check:pack

# workspace boundaries
pnpm run check:boundaries

# workspace targets (after building @simbo/target-config-check-cli)
pnpm run check:targets

# dependency licenses (after building @simbo/pnpm-license-check-cli)
pnpm run check:licenses

# platform targets against current data (fetches data, not part of preflight)
pnpm run platform-check
```

`preflight` runs in two Turbo runs after the install. The first
(`preflight:checks`) builds all packages and runs the ESLint, type, and archive
checks of the packages and the ESLint and type checks of the root; the build of
the site `packages-typedocs` runs TypeDoc. The second (`preflight:repository`)
runs the tests and the format, spelling, boundaries, target, and license checks
in parallel, with the builds of the first run (`--only`). Last, it updates the
packages list. Both runs show only the logs of failed tasks and continue after a
failure, so one run reports all failures.

The format and spelling checks depend on the builds of `@simbo/prettier-config`
and `@simbo/cspell-config` in Turbo. The install builds both (`prepare`), so
`pnpm run check:format`, `fix:format`, and `check:spelling` and the editor
integrations work right after `pnpm install`.

The archive check packs the package once with `pnpm pack`, as the release does,
into `node_modules/.cache/check-pack/`. [publint](https://publint.dev) checks
the archive and fails on errors and warnings (`--strict`), such as a file that
`exports`, `main`, `types`, or `bin` names but the archive misses. Then
[Are the Types Wrong?](https://github.com/arethetypeswrong/arethetypeswrong.github.io)
(`attw`) resolves the types of every entry point in the archive as TypeScript
users do, with the `node16` and `bundler` module resolution of ESM packages
(`--profile esm-only`), and fails if an entry point has no types or wrong ones.
It runs its own TypeScript version, 5.6, independent of the repository. The
release verifies separately that the archive has no workspace ranges.

Turbo caches the ESLint, type, and archive checks. A package's checks rerun when
its files, the builds of its workspace dependencies, its locked dependencies, or
a global input (`.npmrc`, `.nvmrc`, `pnpm-workspace.yaml`, the root
dependencies) change; the root checks rerun when the root files change. Tests
and the format, spelling, boundaries, target, and license checks always run. To
skip the cache, add `--force` to a `turbo run` command.

The Checks workflow runs the same tasks as `preflight` without its scripts, in
three parallel jobs that each build what they need: `eslint` runs the ESLint
checks; `packages` runs the type and archive checks and checks that the packages
list is current; `tests` runs the tests and the repository checks. Each Turbo
run starts a task only once; later runs pass `--only` instead of building again.
The job `checks` passes when all three jobs pass; it is the required status
check. In pull requests that change only files in workspaces and `.changeset/`,
the workflow runs the ESLint, type, and archive checks only for the affected
packages and their dependents (`--affected`); all other runs check everything.
Pull requests restore the Turbo cache of each job's latest run on `main`, so
unchanged checks come from the cache. Merges to `main` start without a cache,
check everything, and save a fresh cache. Release commits reuse the cache of the
merge they release, since they change only versions, changelogs, and changesets.
Drafts skip the sites, such as TypeDoc, and the check "Base Must Be Released"
(see "Releases"), which run once the pull request is ready for review.

The boundaries check also enforces package layers. Each package declares one tag
in its `turbo.json`, and the root `turbo.json` defines which tags may depend on
each other, including transitive and development dependencies:

| Tag      | Packages                                            | May depend on                     |
| -------- | --------------------------------------------------- | --------------------------------- |
| `config` | shared configurations, like `eslint-config`         | `config`                          |
| `core`   | utilities without internal dependencies             | `config`                          |
| `lib`    | libraries and plugins                               | `config`, `core`, `lib`           |
| `cli`    | command line tools                                  | `config`, `core`, `lib`           |
| `meta`   | the private `packages-changelog` package            | nothing depends on it             |
| `site`   | private sites in `sites/`, like `packages-typedocs` | everything; nothing depends on it |

No package may depend on `cli`, `meta`, or `site` packages. Every workspace
implicitly depends on the repository root, so the root must only add `config`
packages as development dependencies.

The target check (`target-config-check-cli`) makes sure that the root and every
workspace, private ones included, are configured for the environment they run
in. The target follows from each `package.json`:

| Declares                       | Target      | Presets and configurations             |
| ------------------------------ | ----------- | -------------------------------------- |
| `engines.node`                 | `node`      | `node`, Vitest environment `node`      |
| `browserslist`                 | `browser`   | `browser` or a preset based on it      |
| `engines.node`, `browserslist` | `universal` | `universal`, Vitest environment `node` |

The `extends` chain of `tsconfig.json` and `tsconfig.build.json` must contain
the `@simbo/tsconfig` preset of the target and no preset of another target;
`browser` workspaces may extend a preset based on `browser`, such as `vite` or
`vue`. The ESLint configuration must use only the configurations of
`@simbo/eslint-config` for the target. A `browserslist` must start with
`extends @simbo/browserslist-config` and must be declared in `package.json`, not
in a `.browserslistrc` or `browserslist` file. Every public workspace must
declare `sideEffects`, so bundlers know which modules they may drop, also for
packages that run in Node.js: `false` for plain modules, a list such as
`["*.css"]` for packages that ship CSS, or `["./dist/cli.js"]` for CLIs. Files
that a workspace does not have are not checked; private workspaces without a
target are skipped. See the README of `@simbo/target-config-check` for the
details.

The license check (`pnpm-license-check.config.yml`) checks the licenses of the
production dependencies of all packages in `packages/` against a list of allowed
SPDX licenses, using the installed modules.

The root uses `monorepo-packages-list-cli` (`packages-list.config.ts`,
`packages-list` script), `platform-check-cli` (`platform-check.config.yml`,
`platform-check` script), `pnpm-license-check-cli`
(`pnpm-license-check.config.yml`, `check:licenses` script) and
`target-config-check-cli` (`check:targets` script) from their build output
without declaring them, so the layer rules stay intact; the Turbo root tasks
build `monorepo-packages-list-cli` first, because its configuration imports it.

#### Docs

The TypeDoc pages are the private site `sites/packages-typedocs`; see its
[README.md](sites/packages-typedocs/README.md).

```bash
# build all packages and the TypeDoc pages
pnpm exec turbo run build --filter=packages-typedocs

# serve the pages locally
pnpm --filter=packages-typedocs run serve
```

### Releases

Adding changesets to the main branch will automatically create releases for the
affected packages. Each package is tagged as `<name>/v<version>` with its full
package name, and built and packed once for its GitHub release; the npm
publishing workflow verifies that same archive and uploads it unless the package
is private. See [NPM_PUBLISHING.md](./NPM_PUBLISHING.md) for first publishes and
retries.

The workflows hand over with `gh workflow run` and the full SHA of the commit.
Dispatched runs of the Release and CodeQL workflows run only when the previous
workflow on `main` dispatched them; manual runs are skipped. Retry a failed run
with "Re-run", which keeps the original actor.

Sites in `sites/` are private workspaces with the Turbo tag `site`. They are
released like packages, but never published to npm. A site lists the workspaces
it is built from as `workspace:*` dependencies, not development dependencies:
Changesets then releases a patch of the site with every release of one of them,
as it does for every dependent package. The GitHub Release workflow dispatches
the Docs workflow for each release of the latest stable version of
`packages-typedocs`, so that a re-run for an older tag never replaces newer
pages. Docs accepts only a published stable release and deploys its verified
tarball (`package/dist/`) to GitHub Pages; to roll back, run it by hand with an
earlier version.

The release jobs install only what they run: the GitHub Release workflow the
tagged workspace with its workspace dependencies, the Release workflow its
tools; Publish and Docs install nothing.

Every merge to `main` releases on its own. All changesets go through one policy,
checked by
[`simbo-actions/changesets-policy`](https://github.com/simbo-actions/changesets-policy):

- Every changeset must be valid, and no changeset that a release consumed may
  come back. Violations fail the checks of every pull request and push, and
  never dispatch a release; drafts only get warnings.
- A pull request adds a changeset that releases a package; Dependabot updates of
  workflows need none.
- A pull request to `main` merges only on top of a released `main`: the check
  fails while the base still has unreleased changesets, that is, changeset files
  that `changeset version` would consume. Branch protection requires an
  up-to-date branch, so the branch is updated after the release commit anyway,
  and the check passes then. Pull requests to other branches, such as stacked
  ones, may have unreleased changesets in their base.
- A push to `main` with pending changesets dispatches the release.

#### Writing Changesets

Each changeset becomes one entry in the changelogs of its packages: the first
paragraph is the entry, everything after it is nested below. Keep changelogs
readable by writing changesets by topic:

- Add at least one changeset to every pull request or commit on `main`. Use a
  package changeset when the published package changes for its users (behavior,
  API, types, runtime dependencies, shipped docs). Record everything else, such
  as tooling, CI, docs outside packages, development dependency updates and
  refactorings without user-facing changes, in a changeset for the private
  `packages-changelog` package. Never add empty changesets.
- Cover one topic per changeset. If the summary needs an "and" to join two
  topics, write two changesets. One changeset may cover several packages, with
  different bump types, if the change is the same for all of them.
- Start with a one-sentence summary in the imperative that is readable on its
  own. List the details below it; every item must belong to that summary.
- End with a paragraph on migration or impact for major changes and for changes
  that can cause new errors.
- Update a single dependency in one sentence (``Update `execa` to ^10.2.1.``).
  Update several as `Update dependencies.` with a list of names and ranges.
- Name the file after the topic, for example `update-p-queue.md`.

```md
---
'@simbo/monorepo-utils': patch
---

Update `p-queue` to ^10.0.0 and adapt to its queue behavior.

- `readWorkspaces()` reports only the workspaces that failed.
- Both functions reject a `concurrency` that is not a positive integer.
```

To preview the changelog entries, apply the changesets in a temporary worktree.
It starts from the last commit, so commit the changesets first:

```bash
git worktree add --detach ../packages-preview
cd ../packages-preview && pnpm install
pnpm exec turbo run build --filter='@simbo/prettier-config'
pnpm exec changeset version
git diff -- '**/CHANGELOG.md'
cd - && git worktree remove --force ../packages-preview
```

#### Continuous Integration Flow

```mermaid
---
config:
  look: classic
  htmlLabels: false
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji"'
  fontSize: 16
  flowchart:
    wrappingWidth: 400
    nodeSpacing: 30
    rankSpacing: 40
---
flowchart LR

  subgraph ChecksWorkflow[".github/workflows/checks.yml"]
    PushToMain@{ shape: rounded, label: "📥 Pushed to Main" }
    RunESLint["🧹 Run ESLint"]
    BuildPackages["👷 Build Packages<br>and Sites"]
    RunTests["👨‍🔬 Run Tests"]
    RunChecks["👨‍🏫 Run Checks"]
    ChecksPassed{"✅ All Checks<br>Passed?"}
    Changesets{"📄 Unreleased<br>Changesets?"}
    ReleaseEventDispatch["🎉 Dispatch<br>Release Workflow"]

    direction TB
    PushToMain --> RunESLint
    PushToMain --> BuildPackages
    PushToMain --> RunTests
    BuildPackages --> RunChecks
    RunESLint --> ChecksPassed
    RunChecks --> ChecksPassed
    RunTests --> ChecksPassed
    ChecksPassed --"YES"--> Changesets
    Changesets --"YES"--> ReleaseEventDispatch
    Changesets --"NO"--> CodeQLDispatch["🛡️ Dispatch<br>CodeQL Workflow"]
  end

  subgraph ReleaseWorkflow[".github/workflows/release.yml"]
    ReleaseEvent@{ shape: rounded, label: "🎉 Dispatched by Checks<br>for the Checked Commit" }
    CheckCommit["🔎 Check that Main<br>Is Still at the Commit"]
    IntegrateChangesets["🔄 Apply Changesets<br>and Sync Versions"]
    CollectPackages["🧾 Find Changed<br>Packages"]
    UpdatePackageDocs["📝 Update<br>Package Lists"]
    CommitAndPushChanges["💾 Create Signed<br>Release Commit"]
    PushReleaseTags["🏷️ Create Release Tags<br>for Bumped Packages<br>NAME/vVERSION"]

    direction TB
    ReleaseEvent --> CheckCommit
    CheckCommit --> IntegrateChangesets
    IntegrateChangesets --> CollectPackages
    CollectPackages --> UpdatePackageDocs
    UpdatePackageDocs --> CommitAndPushChanges
    CommitAndPushChanges --> PushReleaseTags
  end

  subgraph GitHubReleaseWorkflow[".github/workflows/github-release.yml"]
    TagEvent@{ shape: rounded, label: "🏷️ Tag Pushed<br>NAME/vVERSION" }
    ValidateRelease["🧾 Find Workspace<br>and Validate<br>Package Identity"]
    BuildPackage["👷 Build Tagged<br>Package"]
    PackTarball["📦 Prepare Tarball<br>with Checksum"]
    ExtractChangelogEntry["📝 Extract<br>Changelog Entry"]
    UploadDraft["🎁 Create Draft Release<br>and Upload Assets"]
    PublishRelease["🚀 Publish Final Release<br>with Tarball<br>and Checksum"]
    DocsDispatch["📘 Dispatch Docs for<br>the Latest Stable<br>packages-typedocs"]

    direction TB
    TagEvent --> ValidateRelease
    ValidateRelease --> BuildPackage
    BuildPackage --> PackTarball
    PackTarball --> ExtractChangelogEntry
    ExtractChangelogEntry --> UploadDraft
    UploadDraft --> PublishRelease
    PublishRelease --> DocsDispatch
  end

  subgraph PublishWorkflow[".github/workflows/publish.yml"]
    ReleasePublished@{ shape: rounded, label: "🎉 GitHub Release<br>Published" }
    DownloadArchive["📥 Fetch Release Tarball<br>with Checksum"]
    VerifyDownload["🔐 Verify Identity<br>and Checksum"]
    ValidatePublish["🧾 Parse Package<br>Identity from Tag"]
    PublishToNpm["🚛 Publish Tarball<br>to NPM, unless Private"]

    direction TB
    ReleasePublished --> ValidatePublish
    ValidatePublish --> DownloadArchive
    DownloadArchive --> VerifyDownload
    VerifyDownload --> PublishToNpm
  end

  subgraph DocsWorkflow[".github/workflows/docs.yml"]
    SiteReleasePublished@{ shape: rounded, label: "🎉 Dispatched by GitHub Release<br>for packages-typedocs" }
    DownloadPages["📥 Fetch Release Tarball<br>with Checksum"]
    VerifyPages["🔐 Verify Identity<br>and Checksum"]
    DeployPages["🚚 Deploy package/dist<br>to GitHub Pages"]

    direction TB
    SiteReleasePublished --> DownloadPages
    DownloadPages --> VerifyPages
    VerifyPages --> DeployPages
  end

  ChecksWorkflow Link1@=== ReleaseWorkflow
  ReleaseWorkflow Link2@=== GitHubReleaseWorkflow
  GitHubReleaseWorkflow Link3@=== PublishWorkflow
  GitHubReleaseWorkflow Link4@=== DocsWorkflow

  linkStyle default stroke:#888888,stroke-width:1.5px;

  classDef animateLink stroke: #888888,stroke-dasharray:9,5,stroke-dashoffset:900, animation: dash 25s linear infinite;
  class Link1,Link2,Link3,Link4 animateLink

  classDef workflow stroke:#888888,fill:transparent,font-size:12px;
  class ChecksWorkflow,ReleaseWorkflow,GitHubReleaseWorkflow,PublishWorkflow,DocsWorkflow workflow

  classDef event stroke:#B54BC8,stroke-width:2px,fill:transparent;
  class PushToMain,TagEvent,ReleaseEvent,ReleasePublished,SiteReleasePublished event

  classDef step stroke:#6366F1,stroke-width:2px,fill:transparent;
  class BuildPackages,RunTests,RunChecks,ReleaseEventDispatch,CodeQLDispatch,CheckCommit,IntegrateChangesets,CollectPackages,UpdatePackageDocs,CommitAndPushChanges,PushReleaseTags,ValidateRelease,BuildPackage,PackTarball,ExtractChangelogEntry,UploadDraft,PublishRelease,DocsDispatch,ValidatePublish,DownloadArchive,VerifyDownload,PublishToNpm,DownloadPages,VerifyPages,DeployPages step

  classDef gate stroke:#E67E22,stroke-width:2px,fill:transparent
  class ChecksPassed,Changesets gate

```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
