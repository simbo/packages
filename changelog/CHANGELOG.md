# packages-changelog

## 1.8.48

### Patch Changes

- 08f6abb: Raise the test and hook timeouts of packages whose tests run real Git
  to 20 seconds.

  - `git-repository`, `git-fixture`, `git-changes`, and `github-event-commits`
    timed out at the default 5 seconds when several test runs, such as parallel
    `pnpm preflight` runs, loaded the machine; measured tests took up to 9
    seconds.
  - `changesets-utils` and `git-temporary-worktree` already use 20 seconds.

## 1.8.47

### Patch Changes

- fb00e59: Describe the publish preview of `publish-initial` in
  `NPM_PUBLISHING.md`.

  - Explain that the `Skip publishing … (dry run)` warning of
    `pnpm publish --dry-run` refers to the preview only, and that the real
    publish follows the confirmation.

## 1.8.46

### Patch Changes

- d9fa170: Read the workspaces of the repository with `readPackages()` from
  `@simbo/monorepo-utils`, which replaces `readWorkspaces()`.

  - `scripts/version-bumps.js` and the TypeDoc configuration and its test in
    `sites/packages-typedocs` switch without a change in behavior.
  - They still fail if no monorepo is found.

## 1.8.45

### Patch Changes

- df6192a: Add `web-features` ^3.48.0 and `@mdn/browser-compat-data` ^8.1.11 as
  development dependencies of the repository root, from which
  `pnpm run platform-check` now loads them.
- df6192a: Update development dependencies.

  - `rollup` ^4.69.2 in `@simbo/platform-check` and
    `@simbo/rollup-github-actions-config`
  - Transitive dependencies in the lockfile to the newest versions within their
    ranges, such as `brace-expansion` 5.1.2, `flatted` 3.5.1 and `minimatch`
    11.0.10

## 1.8.44

### Patch Changes

- 9136801: Remove the deprecated package `@simbo/git-constants` from the
  monorepo.

  - Its final release 3.1.1 points to `@simbo/git-refs` for the ref prefixes.
  - Remove it from the documented packages of `packages-typedocs`.
  - Keep the tags `@simbo/git-constants/v*` and their GitHub releases.

## 1.8.43

### Patch Changes

- 1ab56dc: Publish new packages by hand with `@simbo/package-archive-cli`
  instead of the repository script.

  - `pnpm run publish-initial '<tag>'` builds the CLI and runs
    `package-archive publish`; `pnpm run publish-initial:check '<tag>'` verifies
    without publishing.
  - The GitHub CLI gets the host of the `origin` remote, so `GH_HOST` is no
    longer needed when the default host of the GitHub CLI is another one.
  - `scripts/publish-release.js` and its test are removed.

## 1.8.42

### Patch Changes

- 6baea26: Remove the deprecated packages `@simbo/find-git-repository-root` and
  `@simbo/is-git-repository-root` from the monorepo.

  - Their final releases 4.0.5 point to `@simbo/git-repository`, which provides
    both functions unchanged.
  - Remove them from the documented packages of `packages-typedocs`.
  - Keep their tags `@simbo/<name>/v*` and their GitHub releases.

## 1.8.41

### Patch Changes

- 82b6520: Run commands in the tests of `@simbo/pnpm-license-check` with
  `@simbo/exec-file`.

  - The temporary pnpm project helper installs with `execFile()` from
    `@simbo/exec-file` instead of `promisify(execFile)` from
    `node:child_process`.

## 1.8.40

### Patch Changes

- 4cea0dd: Update GitHub Actions.

  - `simbo-actions/signed-commit` to v2.0.5
  - `simbo-actions/staged-release` to v1.0.7

## 1.8.39

### Patch Changes

- d45a219: Run the target check with `@simbo/target-config-check-cli` instead of
  the repository script `scripts/check-targets.js`.

  - `check:targets` runs the CLI from its build output; the Turbo task builds it
    first instead of `@simbo/monorepo-utils`.
  - The check now also covers the repository root and the private workspaces;
    all of them pass.
  - `sideEffects` is required for every public package, not only for browser and
    universal packages; the README describes the rule.
  - `scripts/check-targets.js` and its test are deleted.

## 1.8.38

### Patch Changes

- 90d5b2a: Declare `sideEffects` in every public package, not only in packages
  that run in browsers.

  - The steps for a new package in `MAINTAINING.md` ask for `sideEffects` in
    every package: `false`, the CSS files a package ships, or
    `["./dist/cli.js"]` for a CLI.

## 1.8.37

### Patch Changes

- 15fbb7f: Make a test of `@simbo/pnpm-license-check` independent of the pnpm
  version and the terminal width.

  - The test for a failing pnpm command no longer expects pnpm's error text in
    one line, because pnpm wraps it to the terminal width with frame characters
    and its wording differs between versions.

## 1.8.36

### Patch Changes

- 824c091: Check the licenses of the production dependencies with
  `pnpm run check:licenses`.

  - `pnpm-license-check.config.yml` checks all packages in `packages/` and
    allows 0BSD, Apache-2.0, BlueOak-1.0.0, BSD-2-Clause, BSD-3-Clause,
    CC-BY-3.0, CC-BY-4.0, CC0-1.0, ISC, MIT, PSF-2.0 and Python-2.0.
  - The check runs in `check`, in `preflight` and therefore in the Checks
    workflow, using `pnpm-license-check-cli` from its build output.
  - The TypeDoc site documents `@simbo/pnpm-license-check` and
    `@simbo/pnpm-license-check-cli`.
  - `MAINTAINING.md` describes what to do when the check fails.

## 1.8.35

### Patch Changes

- 3ae5e70: Extend the CodeQL exception for
  `js/second-order-command-line-injection` in `MAINTAINING.md` to
  `@simbo/exec-file`.

## 1.8.34

### Patch Changes

- 6e96114: Remove the temporary `minimumReleaseAge` exclusion for
  `write-package@8.0.0`, which is now two days old.

## 1.8.33

### Patch Changes

- baa5bdd: Remove the ineffective `allowDefaultProject` option from the ESLint
  configurations of the repository root and the packages.

  - The configurations use `parserOptions.project`, and typescript-eslint reads
    `allowDefaultProject` only inside `parserOptions.projectService`, so the
    option was silently ignored.
  - Linting does not change: every linted JavaScript file is already part of the
    TypeScript program through the `include` of its `tsconfig.json`, or is
    ignored.

## 1.8.32

### Patch Changes

- 1666a0e: Pack each package once for the archive check.

  - `check:pack` packs with `pnpm pack` into `node_modules/.cache/check-pack/`
    and runs publint and `attw` on that archive.
  - `attw` checks the archive that the release publishes instead of packing its
    own with `npm pack`.

- 1666a0e: Check in the Checks workflow that the packages list is current.

  - The job `packages` regenerates the package count in `README.md` and
    `PACKAGES.md` and fails if either file changes.

- 1666a0e: Run the Checks workflow in three parallel jobs without the preflight
  scripts.

  - The job `eslint` runs the ESLint checks, the job `packages` the type and
    archive checks, and the job `tests` the tests and the repository checks;
    each builds what it needs.
  - The job `checks` passes only when all three jobs pass and stays the required
    status check; the release and CodeQL dispatches wait for it.
  - Each Turbo run starts a task only once; later runs pass `--only` instead of
    cleaning and restoring the builds again.
  - Each job restores and saves its own Turbo cache.
  - `preflight:repository` runs with the builds of `preflight:checks`
    (`--only`).

- 1666a0e: Build the Prettier and CSpell configurations through Turbo and on
  install.

  - `//#check:format` and `//#check:spelling` depend on the builds of
    `@simbo/prettier-config` and `@simbo/cspell-config` in `turbo.json`.
  - `check:format`, `fix:format`, and `check:spelling` call Prettier and CSpell
    directly; the `x:prettier` and `x:cspell` scripts are removed.
  - `prepare` builds both configurations, so the scripts and the editor
    integrations work right after `pnpm install`.
  - `check` runs all repository checks in one Turbo run.

## 1.8.31

### Patch Changes

- 07350d5: Check the types in package archives with Are the Types Wrong?

  - `check:pack` in every package also runs `attw --pack . --profile esm-only`,
    which resolves the types of every entry point as TypeScript users do and
    fails if an entry point has no types or wrong ones.
  - This restores the check that an exported JavaScript file has declarations,
    which the switch to publint dropped.
  - `attw` runs its own TypeScript 5.6; `MAINTAINING.md` notes to check it after
    a major update of `typescript`.

## 1.8.30

### Patch Changes

- fc60bbf: Check package archives with publint instead of a repository script.

  - `check:pack` in every package runs `publint --pack pnpm --strict`, which
    lints the archive that `pnpm pack` creates and fails on errors and warnings.
  - Remove `scripts/check-pack.js`. The check that an exported JavaScript file
    has a declaration file next to it is dropped; publint does not cover it.
  - The release still verifies that an archive has no workspace ranges.

## 1.8.29

### Patch Changes

- 429be5e: Check the platform targets of the repository with
  `pnpm run platform-check`.

  - `platform-check.config.yml` records that Node.js 22 was dropped before its
    end of life.
  - The root uses `platform-check-cli` from its build output, like
    `monorepo-packages-list-cli`; the YAML configuration needs no build before
    the root checks.
  - The TypeDoc site documents `@simbo/platform-check` and
    `@simbo/platform-check-cli`.
  - `MAINTAINING.md` names the check in "Node.js Versions" and "ECMAScript
    Versions".

## 1.8.28

### Patch Changes

- bbca737: Accept the `minimatch` 10 `escape()` advisory until the existing
  `minimatch` exception expires.

  - Extend the `minimatch` 10 exception in "Security Alerts" with
    GHSA-c859-jr93-m5j4, which affects only `minimatch.escape()`.
  - Neither `typedoc` nor `typescript-eslint` calls `escape()`, and minimatch 10
    has no fixed release.

## 1.8.27

### Patch Changes

- 88627da: Remove the `deepmerge-ts` override, since `write-package` 8 requires
  version 8.

  - Remove `write-package>deepmerge-ts` from the overrides in
    `pnpm-workspace.yaml`.
  - Remove the `deepmerge-ts` exception from "Security Alerts" in
    `MAINTAINING.md`.

## 1.8.26

### Patch Changes

- 567f779: Resolve dependencies within their ranges and audit them in the npm
  dependency update runbook.

  - Run `pnpm update -r` after the `ncu` updates, so that transitive
    dependencies in the lockfile are updated too.
  - Run `pnpm audit` and assess remaining findings as security alerts.
  - Record updates that change only the lockfile in a `packages-changelog`
    changeset.

- 567f779: Update the locked dependencies to the newest versions within their
  ranges.

  - `cross-spawn` to 7.1.2, which fixes command injection on Windows (advisories
    [1](https://github.com/advisories/GHSA-w3gc-668g-rf8f) and
    [2](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)).
  - Other transitive dependencies to their latest patch and minor versions, such
    as `@octokit/request`, `brace-expansion`, `postcss` and `tinyexec`.

## 1.8.25

### Patch Changes

- 83007c8: Hold `type-fest` at ^5 in the dependency updates until 2027-02-28.

  - Version 6 requires `exactOptionalPropertyTypes` and removes types, and the
    published packages expose its types to their users, so it needs its own
    major releases.

- 83007c8: Update development dependencies.

  - `@changesets/cli` to ^3.1.0
  - `@commitlint/cli`, `@commitlint/lint`, `@commitlint/load` and
    `@commitlint/types` to ^21.3.0
  - `@cspell/cspell-types` and `cspell` to ^10.6.0
  - `@types/node` to ^24.19.4
  - `@vitest/coverage-v8`, `@vitest/ui` and `vitest` to ^5.1.2
  - `eslint` to ^10.16.0
  - `rollup` to ^4.69.0
  - `vite` to ^8.4.0
  - Adapt the tests to the reworded parse errors of `@changesets/read`.

- 83007c8: Update GitHub Actions.

  - `simbo-actions/signed-commit` to v2.0.1
  - `simbo-actions/staged-release` to v1.0.4

## 1.8.24

### Patch Changes

- e1f64b6: Add the workspace folder `sites/` for private sites.

  - `pnpm-workspace.yaml` and `workspaces` list `sites/*`.
  - The Turbo boundaries tag `site` may depend on every workspace; no workspace
    may depend on it.
  - The Checks workflow checks only the affected workspaces when a pull request
    changes nothing but workspaces in `sites/`, `packages/`, `changelog/`, and
    changesets.
  - Drafts skip the build and checks of the sites, which replaces the root
    script `preflight:repository:no-docs`.
  - The packages list links API documentation only for the packages that
    `packages-typedocs` depends on, which are the ones it documents.

- e1f64b6: Deploy the TypeDoc pages from the releases of `packages-typedocs`.

  - After a release of `packages-typedocs`, a separate job of the GitHub Release
    workflow dispatches the Docs workflow, but only for the latest stable
    version, so that a re-run for an older tag never replaces newer pages.
  - The Docs workflow accepts only a published stable release, verifies its
    tarball, and deploys `package/dist/` to GitHub Pages. A manual run with a
    version deploys that release, for example to roll back.
  - The Release workflow no longer dispatches the Docs workflow.
  - The root scripts `docs`, `docs:typedoc`, `clean:docs`, and `serve:docs` and
    the root task `//#docs:typedoc` are removed; TypeDoc and its plugins are
    development dependencies of the site.

- e1f64b6: Install only what the release jobs run.

  - The GitHub Release workflow installs the root, the tagged workspace with its
    workspace dependencies, and `@simbo/monorepo-utils`.
  - The Release workflow installs the root and its tools, and updates the
    lockfile with `pnpm install --lockfile-only`.

## 1.8.23

### Patch Changes

- 9a01ce6: Accept `@simbo/tsconfig/vite` in the target check of `browser`
  workspaces.
- 9a01ce6: Document how the `@simbo/tsconfig` presets follow the supported
  environments.

  - `MAINTAINING.md` describes the rules for `lib`, `target` and
    `resolveJsonModule` and where to check them.

## 1.8.22

### Patch Changes

- f6fc00e: Document how spelling findings are handled.

  - New section "Spelling Findings" in `MAINTAINING.md`: `@simbo/cspell-config`
    should be useful for every project that uses it, so ordinary English words
    and common technical terms and abbreviations, including those that its users
    report, are added to `@simbo/cspell-dictionaries` with a minor changeset
    instead of rewording. Only words that make no sense in any other project
    stay in a project's configuration. Dictionaries that come with CSpell are
    checked first.
  - "Adding a Package" and `AGENTS.md` point to it.
  - `cspell.yml` gets the dictionaries through `@simbo/cspell-config` again
    instead of from the workspace, and no longer lists `Sindre` and `Sorhus`;
    the dictionaries know them.

## 1.8.21

### Patch Changes

- c2dee8c: Check the spelling of the repository with
  `@simbo/cspell-dictionaries`.

  - `cspell.yml` imports the extension of the new package from its workspace, so
    words in its dictionaries, such as `unscanned`, are known in the repository.

## 1.8.20

### Patch Changes

- 07b336e: Skip what drafts do not need in the pull request checks, and check
  pull requests again when they are ready for review.

  - Drafts skip TypeDoc and the check "Base Must Be Released"; the new script
    `preflight:repository:no-docs` runs the repository checks without TypeDoc.
  - The Checks workflow now also runs on `ready_for_review`. Before, a draft
    marked as ready without another push was never checked for a changeset.

- 07b336e: Scan `main` with CodeQL only once per merge, in a workflow of this
  repository instead of the default setup.

  - The new workflow `codeql.yml` scans pull requests, runs weekly, and is
    dispatched by the Checks workflow for every commit on `main` that has no
    unreleased changesets: release commits and merges that release nothing.
  - Pull request scans skip drafts until they are ready for review, skip pull
    requests that change only Markdown files and changesets, and are canceled by
    a new push.
  - Dispatched runs are runs of their own and scan the checked commit; manual
    runs are skipped.
  - A merge with changesets is scanned through its release commit instead of
    twice.
  - It scans the languages `actions` and `javascript-typescript` with the
    categories of the default setup, so existing alerts carry over.

## 1.8.19

### Patch Changes

- 5b5cf3c: Reuse the Turbo cache of the released merge in the checks of release
  commits.

  - Release commits on `main`, pushed by the release app with a `ci(release):`
    message, restore the Turbo cache of the latest run on `main`, which is the
    run of the merge they release.
  - They change only versions, changelogs, and changesets, so the checks of
    released packages run again and the checks of all other packages come from
    the cache.
  - Merges to `main` still start without a cache and check everything.

## 1.8.18

### Patch Changes

- 968c2fb: Give the Git-based tests of `@simbo/changesets-utils` and
  `scripts/unreleased-changesets.js` 20 seconds, since they timed out on a
  loaded machine.
- 968c2fb: Merge pull requests only on top of a released `main`.

  - The new check step "Base Must Be Released" fails while the base of a pull
    request still has unreleased changesets, so that every merge is released on
    its own.
  - Pushes to `main` dispatch the release by the same rule, with
    `@simbo/changesets-utils` instead of a `find` over `.changeset/`: changesets
    that `changeset version` would not consume no longer trigger a release, and
    invalid ones still do.
  - `scripts/unreleased-changesets.js` checks a commit in a temporary worktree.
  - `README.md` and `MAINTAINING.md` describe the check and how to merge a fix
    while `main` is stuck.

## 1.8.17

### Patch Changes

- b19dfba: Require types in separate type files in the assistant rules.

  - `AGENTS.md` asks for `interface` and `type` declarations in
    `<name>.types.ts` or `*.interface.ts` files, never in implementation files.

## 1.8.16

### Patch Changes

- 6f1855a: Integrate the `css-reset-and-normalize` workspace into the repository
  tooling.

  - Ignore its build output `css/` and `scss/` in Git and Prettier.
  - Add the name of the modern-normalize author to the CSpell words.
  - Exclude it from TypeDoc and the documentation links of the packages list.
  - Deny the optional build script of `@parcel/watcher`, a dependency of `sass`,
    in `allowBuilds`.

## 1.8.15

### Patch Changes

- 3128ab2: Require `sideEffects` in `browser` and `universal` workspaces.

  - `check:targets` reports a `browser` or `universal` workspace without
    `sideEffects` in `package.json`; any value is accepted, since packages that
    ship CSS must list it.
  - The runbook "Adding a Package" names `browserslist` and `sideEffects` and
    their position in `package.json`.

## 1.8.14

### Patch Changes

- 9fa3639: Sort the packages list in `PACKAGES.md` by package title.

  - `packages-list.config.ts` sets `sortCompareFn` to compare the README titles
    instead of the workspace folders.

## 1.8.13

### Patch Changes

- 2e14df2: Check that every workspace is configured for the environment it
  targets.

  - `scripts/check-targets.js` derives the target `node`, `browser` or
    `universal` from `engines.node` and `browserslist` in `package.json`.
  - It checks the `@simbo/tsconfig` presets, the `@simbo/eslint-config`
    configurations, the Vitest environment and the shared Browserslist
    configuration.
  - The check runs as `check:targets` in `check`, `preflight` and the Checks
    workflow.

## 1.8.12

### Patch Changes

- c2226da: Document how to add a package in `MAINTAINING.md`.

  - The runbook lists the files, `package.json` fields and README structure of a
    new package.
  - `LICENSE.md` carries the year the package is created and never changes
    afterwards.

## 1.8.11

### Patch Changes

- 3ba67a6: Reuse the Turbo cache of `main` in pull request checks.

  - Runs on `main` start without a cache, check everything, and save the Turbo
    cache with `actions/cache`.
  - Pull requests restore the cache of the latest run on `main` and save none,
    so checks of unchanged packages come from the cache.

## 1.8.10

### Patch Changes

- c57cedf: Check only the affected packages in pull requests that change only
  workspaces.

  - The Checks workflow passes `--affected` to the ESLint, type, and archive
    checks when a pull request changes only files in workspaces and
    `.changeset/`. Turbo then checks the changed packages and their dependents.
  - Pull requests that change root files, such as the lockfile, `turbo.json`, or
    workflows, and pushes to `main` check everything.
  - The workflow always builds all packages and runs the tests, TypeDoc, and the
    format, spelling, and boundaries checks.
  - `preflight:checks` and `preflight:repository` hold the two Turbo runs, so
    `preflight` and the workflow run the same tasks.

- c57cedf: Check the archive of every package with `check:pack`.

  - `scripts/check-pack.js` packs a package with `pnpm pack`, as the release
    does, and fails if the packed manifest has another name or version or
    workspace ranges, or if a file that `exports`, `main`, `types`, or `bin`
    names, or the declaration file of an exported JavaScript file, is missing.
  - Every published package gets a `check:pack` script; Turbo caches it and
    reruns it when the package, its build, or the check scripts change.
  - The workspace range check is shared with `scripts/release-package.js`.
  - `preflight` and `each:check` run the archive check.

## 1.8.9

### Patch Changes

- fea646f: Cache the ESLint and type checks of packages and the repository root
  with Turbo.

  - A package's checks rerun when its files, the builds of its workspace
    dependencies, its locked dependencies, or a global input (`.npmrc`,
    `.nvmrc`, `pnpm-workspace.yaml`, the root dependencies) change.
  - The type check of a package waits for its own build, because its
    `tsconfig.json` includes `dist/`.
  - The root checks cover only the root files.
  - `each:check` runs `check:eslint` and `check:types` of all packages without
    the root.

- fea646f: Run `preflight` in two parallel phases.

  - The first Turbo run builds all packages and runs the ESLint and type checks
    of the packages and the root.
  - The second Turbo run runs the tests, TypeDoc, and the format, spelling, and
    boundaries checks in parallel; `docs:typedoc` runs TypeDoc without the
    build.
  - Both runs show only the logs of failed tasks and continue after a failure,
    so one run reports all failures.
  - CSpell skips the TypeDoc output in `docs/`, which TypeDoc rewrites while
    CSpell runs; the sources of those pages are checked directly.

## 1.8.8

### Patch Changes

- 6817895: Override `deepmerge-ts` with ^8.0.2 for `write-package` to fix a
  [security advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx).

  - `write-package` 7.2.0 requires `deepmerge-ts` ^7.1.0 and only calls
    `deepmerge()`, which behaves the same in version 8.
  - The exception is recorded in `MAINTAINING.md` until 2027-02-28.

## 1.8.7

### Patch Changes

- bf3749b: Run the tests of `find-git-repository-root` on `@simbo/git-fixture`.

  - Add `@simbo/git-fixture` as a development dependency.

## 1.8.6

### Patch Changes

- 9410189: Break `git status` in the failure test of `git-changes` with a
  corrupt index instead of a missing `HEAD`.

  - Without `HEAD`, Git no longer finds the repository, so the root detection
    fails before `git status` runs.

- 9410189: Run the tests of `is-git-repository-root` on `@simbo/git-fixture`.

  - Add `@simbo/git-fixture` as a development dependency.

## 1.8.5

### Patch Changes

- fa8d241: Run the integration tests of `@simbo/git-changes` on
  `@simbo/git-fixture`.

  - The temporary repository comes from `createGitFixture()` instead of a local
    helper with `execa`.
  - The tests set the neutral Git configuration of the fixture for the process,
    so that `getGitChanges()` does not read the configuration of the host.

## 1.8.4

### Patch Changes

- a68ec52: Stabilize a slow `@simbo/cspell-config` test.

  - Give the changelog commit hash test, which spawns a real CSpell CLI process,
    a 30 second timeout so it no longer fails against the default 5 second limit
    under high system load.

## 1.8.3

### Patch Changes

- 2340885: Remove the note that `pnpm run packages-list` must run in a regular
  clone.

  - The packages list CLI finds the monorepo root, so it updates the files of
    the worktree it runs in.

## 1.8.2

### Patch Changes

- 17dfaec: Adapt the release scripts to `@simbo/monorepo-utils` 4.

  - `scripts/release-package.js` no longer passes the removed `failOnError`
    option.
  - The test fixtures of the release scripts have a root `package.json`, which
    pnpm monorepos need to be detected.

## 1.8.1

### Patch Changes

- dab18e8: Record the CodeQL exception for packages that run Git with the
  arguments of their callers.

  - `js/second-order-command-line-injection` is accepted until 2027-11-27 for
    `@simbo/git-exec` and packages with the same purpose, because they pass the
    arguments to Git as given, without a shell.
  - Their READMEs explain how to pass untrusted values after `--end-of-options`
    or `--`.

## 1.8.0

### Minor Changes

- 19c8dc1: Drop Node.js 22 from the repository's supported Node.js versions.

  - Require Node.js ^24.15.0 || >=26.0.0 in the root and `packages-changelog`
    workspaces.
  - Update the requirements in `README.md` and the documentation index.
  - Remove the `@types/node` exception for Node.js 22 from `MAINTAINING.md` and
    `AGENTS.md`; `@types/node` stays on 24 as the lowest supported major.

### Patch Changes

- 19c8dc1: Point the `repository` field of the manifest to the workspace folder.

  - `repository` uses the object form with `type`, `url`, and `directory`, so
    npm links the package folder and resolves relative links in the README from
    there.
  - `packages-changelog` gets the field for the first time.

## 1.7.9

### Patch Changes

- 1d41ab3: Run the cspell CLI in the `@simbo/cspell-config` tests with
  `promisify(execFile)` instead of `spawnSync`.

## 1.7.8

### Patch Changes

- 1f3126b: Create annotated release tags with `simbo-actions/signed-commit`
  v2.0.0.

  - Each tag has the app as tagger and the message `Release <tag>`.
  - Existing tags were migrated to the same form.

- 1f3126b: Dispatch the Release and Docs workflows with `gh workflow run`
  instead of repository dispatch events.

  - The dispatching jobs need only `actions: write`, not `contents: write` or
    the app token; `peter-evans/repository-dispatch` is no longer used.
  - The Release and Docs workflows run only when dispatched by the previous
    workflow on `main`; manual runs are skipped, and "Re-run" keeps the original
    actor.
  - The Release workflow fails if `main` has moved on from the checked commit;
    the Docs workflow builds the release commit instead of the current `main`.

- 1f3126b: Exclude the local `.claude/` folder from Prettier, so that agent
  worktrees inside it do not break the format check.
- 1f3126b: Name release tags after the full package name, as in
  `@simbo/eslint-config/v3.4.0`.

  - Release assets carry the name that `pnpm pack` gives them, as in
    `simbo-eslint-config-3.4.0.tgz`; existing releases keep their asset names.
  - The release scripts find a workspace by its package name in every workspace
    folder instead of below `packages/`.
  - The bumped packages after `changeset version` come from a script with the
    outputs of the planned `version-bumps` action.
  - Manual runs of the GitHub Release and Publish workflows take `name` and
    `version`.

- 1f3126b: Create a GitHub release for every workspace, private ones included.

  - The Publish workflow verifies every release and publishes it to npm only if
    the packed manifest is not private.
  - Only `packages-changelog` releases become the latest release.

- 1f3126b: Rename the private `changelog` package to `packages-changelog` and
  move it to `./changelog/`.

  - The package name is unscoped, never published, and free on npm, so it can be
    used in release tags.
  - The workspace now lives next to `packages/` and is listed in
    `pnpm-workspace.yaml` and `workspaces`.
  - Its archive contains `CHANGELOG.md` besides the files that pnpm always
    packs.

## 1.7.7

### Patch Changes

- 73b6108: Remove the deprecated `@simbo/import-meta-path` package from the
  repository.

  - Delete the workspace; the published versions stay on npm, deprecated in
    favor of `import.meta.dirname` and `import.meta.filename`.
  - Keep the tags `import-meta-path/v*` and their GitHub releases.

## 1.7.6

### Patch Changes

- ea7f0c0: Add a runbook for deprecating a package to `MAINTAINING.md`.

  - Release a final version with a deprecation notice before removing the
    workspace, in two pull requests.
  - Deprecate the published versions on npm and remove the trusted publisher.
  - Keep the release tags and GitHub releases of the package.

## 1.7.5

### Patch Changes

- 465d563: Document how to handle CodeQL code scanning alerts in
  `MAINTAINING.md`.

  - Fix findings in the code where possible, test code included.
  - Dismiss an alert only with a recorded exception and the same reason on
    GitHub.

- 465d563: Run the ESLint binary in the `eslint-config` runtime test without a
  shell.

  - Pass the arguments to `execFile()` instead of building a command string for
    `exec()`, so paths with spaces or shell characters keep working.
  - Resolve the CodeQL alert `js/shell-command-injection-from-environment`.

## 1.7.4

### Patch Changes

- 88677c6: Show the package identity validation in the release diagram of
  `README.md`.

  - Replace the "Package is Private?" gates in the GitHub release and publish
    workflows with the validation step that rejects private packages.

## 1.7.3

### Patch Changes

- f69acf7: Document how to handle Dependabot security alerts that cannot be
  fixed by an update.

  - Add a "Security Alerts" runbook to `MAINTAINING.md`.
  - Accept `minimatch` 10 (GHSA-g3hv-75wg-m249) until 2026-12-31, because
    `typedoc` still requires it.

## 1.7.2

### Patch Changes

- 989bb6c: Document that `main` accepts changes only through squash-merged pull
  requests.
- 989bb6c: Install dependencies with `pnpm/setup` instead of a separate workflow
  step.

  - Run the install in the setup step of the checks, docs, release, and GitHub
    release workflows, which caches the lockfile verification right after the
    install.
  - Require an existing lockfile with `require-lockfile: true`, which replaces
    `pnpm install --frozen-lockfile`.

- 989bb6c: Reject private packages when validating a release tag instead of
  skipping them.

  - Fail `scripts/release-package.js metadata` for private workspaces, so no job
    builds, packs, or downloads them.
  - Remove the skip steps and their conditions from the GitHub release and
    publish workflows.
  - Drop the `private` output and the duplicate check in
    `scripts/publish-release.js`.

## 1.7.1

### Patch Changes

- 9946fb0: Document recurring maintenance in runbooks.

  - Add `MAINTAINING.md` with runbooks for GitHub Actions updates, npm
    dependency updates, Node.js versions, contributor pull requests, releases
    and exceptions.
  - Point assistants to the runbooks in `AGENTS.md`.

- 9946fb0: Update development dependencies.

  - `@cspell/cspell-types` and `cspell` to ^10.5.2
  - `@vitest/coverage-v8`, `@vitest/ui` and `vitest` to ^5.1.1
  - `eslint` to ^10.15.0
  - `prettier` to ^3.10.1
  - `rollup` to ^4.68.7
  - `turbo` to ^2.11.13
  - Refresh the lockfile within the existing ranges.

- 9946fb0: Update GitHub Actions.

  - `actions/checkout` to v7.0.1
  - `actions/create-github-app-token` to v3.4.0
  - `peter-evans/repository-dispatch` to v4.0.1

- 9946fb0: Update pnpm to 12.21.0.
- 9946fb0: Set up pnpm and Node.js with `pnpm/setup` in all workflows.

  - Replace `pnpm/action-setup` and `actions/setup-node` with one `pnpm/setup`
    v3.2.0 step that reads pnpm from `packageManager` and Node.js from `.nvmrc`.
  - Keep the explicit install steps and the store cache where the workflows
    cached before; the publish workflow still runs without a cache.

## 1.7.0

### Minor Changes

- e2ae724: Enforce package layers with Turbo boundaries.

  - Tag every package as `config`, `core`, `lib`, `cli` or `meta` in its
    `turbo.json`.
  - Allow `config` packages to depend only on other `config` packages, and
    `core` packages on no internal runtime packages.
  - Prevent any package from depending on `cli` or `meta` packages.

- 8f0e0fe: Migrate the workflows to the published Simbo's Actions.

  - Get the app token with `actions/create-github-app-token` in the `release`
    environment, with `contents: write` only, and only in the release and GitHub
    release workflows.
  - Commit release bumps and create the release tags with
    `simbo-actions/signed-commit`, as a verified commit with lightweight tags.
  - Release the commit checked by the checks workflow, and fail if the branch
    has moved since then.
  - Create GitHub releases with `simbo-actions/staged-release`, without marking
    them as the latest release.
  - Use `GITHUB_TOKEN` for checks, the release dispatch, npm publishing, and the
    docs deployment.
  - Pin all actions by commit SHA, set minimal permissions per job, and keep
    checkout credentials out of the working tree.
  - Require pull requests to add a changeset instead of accepting any pending
    one, and drop the removed bundle step from the checks.

- 5d801cb: Simplify the repository tooling.

  - Format all packages from the repository root instead of per package.
  - Build the packages that root checks depend on through Turbo.
  - Lint and type-check the TypeDoc configuration.
  - Remove the unused `bundle` task and the duplicate `engine-strict` setting.
  - Configure changesets for public packages and tag private packages.
  - Pin pnpm with an integrity hash.

- 704a921: Accept Dependabot pull requests that only update workflows without a
  changeset.

  - Skip the changeset requirement when `dependabot[bot]` opened the pull
    request and it changes only files in `.github/workflows/`.
  - Keep requiring a changeset for every other pull request.

- 2c2dce2: Keep the pinned GitHub Actions up to date with Dependabot.

  - Check the actions in the workflows daily.
  - Group the own `simbo-actions/*` actions into one pull request, without a
    cooldown.
  - Open one pull request per update for all other actions, after a cooldown of
    7 days.

- 3982c1d: Use Node.js 26 for development.

  - `.nvmrc` follows the current Active LTS release.
  - Supported Node.js versions follow the Node.js release schedule, and
    `@types/node` follows the lowest supported major version.

### Patch Changes

- 47cf87f: Document when and how to write changesets.

  - Every change gets a changeset: a package changeset when the published
    package changes for its users, otherwise one for this changelog.
  - Each changeset covers one topic with a summary paragraph and lists its
    details.

- 3982c1d: Fix the findings of `eslint-plugin-unicorn` 79 in the repository
  code.

  - Write non-breaking spaces as escape sequences.
  - Simplify a ternary and narrow the scope of types in tests.
  - Remove `eslint-disable` comments that are no longer needed.

- d76a0e2: Stop recording sessions on the documentation pages.
- 492ac88: Update development dependencies.

  - `prettier` to ^3.10.0
  - `rollup` to ^4.68.2
  - `turbo` to ^2.11.11
  - `vite` to ^8.3.8

## 1.6.1

### Patch Changes

- 5f28099: Improve CI diagram rendering compatibility and document the trusted
  publisher's two-day validation deadline with an immediate patch release
  recommendation.

## 1.6.0

### Minor Changes

- 710ac4e: Build package archives once in the GitHub release workflow, then
  verify and publish the same release tarballs to npm. Decouple release creation
  from registry availability and document first publishes and retries using
  release assets.

  Add an interactive pnpm command to download, verify and publish release
  archives locally, including a read-only check mode and tests for invalid
  release assets.

  Keep repository helpers in scripts/ and run their tests through Vitest
  alongside package tests, with a dedicated scripts project for focused runs.

### Patch Changes

- 8e9dabc: Document pnpm 12 with the exact version maintained in package.json,
  and align the release diagram with the existing publish and GitHub release
  workflows.
- e235985: Update pnpm from 12.8.1 to 12.14.0 and development dependencies.
  Remove unused direct `baseline-browser-mapping` dependencies from workspace
  packages. Capture and assert expected release-helper success messages instead
  of printing test fixture output.

## 1.5.6

### Patch Changes

- 4fb4825: minor dependency upgrades
- 9f38803: Disable Turbo update notifications centrally in turbo.json for local
  runs and CI.

## 1.5.5

### Patch Changes

- 9b365b4: update/fix url schemas throughout the repo from http to https
- bf8d6e2: update umami tracking scripts for docs
- c68cba9: upgrade dependencies

## 1.5.4

### Patch Changes

- 1c58f82: cleanup tsconfig files and turbo.json tasks

## 1.5.3

### Patch Changes

- 2ded9ff: Update documentation links from `simbo.codes` to `simbo.de`. Refresh
  repository setup, build, test and publishing instructions, and align the
  documented CI flow with the current workflows.
- 2ded9ff: Upgrade the repository's test tooling to Vitest 5.0.1, including the
  V8 coverage provider and Vitest UI. Explicitly include source files in
  coverage reports, use automatic mock clearing and replace deprecated
  `toThrowError` assertions with `toThrow`.

## 1.5.2

### Patch Changes

- cf94f67: upgrade dependencies

## 1.5.1

### Patch Changes

- faa5cdc: upgrade dependencies

## 1.5.0

### Minor Changes

- f28ce20: upgrades:
  - setup trusted publishing for all packages
  - upgrade to nodejs 24 and npm 11
  - streamline scripts and workflows
  - update workflow events and triggers
  - update workflow naming and structure
  - remove pnpm catalogs setup
  - setup npm-check-updates
  - separate github release from publish workflow
  - update dependants only on minor version bumps when integrating changesets
  - use github app for credentials in workflows

## 1.4.8

### Patch Changes

- adedf36: upgrade dependencies

## 1.4.7

### Patch Changes

- 6457f71: update all eslint configs regarding changed exports for defineConfig
  and globalIgnores
- 6457f71: upgrade dependencies

## 1.4.6

### Patch Changes

- 7540366: improve dispatch events and outputs handling

## 1.4.5

### Patch Changes

- b5fbe82: update pnpm to 10.15.1

## 1.4.4

### Patch Changes

- eb60745: add packages-list script to preflight checks

## 1.4.3

### Patch Changes

- c999daf: combine dependency catalogs to the default catalog

## 1.4.2

### Patch Changes

- 3e6b3eb: automatically generate markdown list of packages
- 51cdb8a: improve vscode performance by setting `search.followSymlinks` to
  false
- ba94173: let docs build fail on warnings

## 1.4.1

### Patch Changes

- 8940463: precede docs build by global build and improve success message for
  preflight script

## 1.4.0

### Minor Changes

- 40384c9: setup turbo tasks for eslint and prettier
- 4bbebf1: setup prettier for all workspaces

### Patch Changes

- 62e9cbf: add `CHANGELOG.md` referring to the actual changelogs and update the
  readme

## 1.3.1

### Patch Changes

- 8009a80: fix var usage in docs workflow

## 1.3.0

### Minor Changes

- a221cdc: setup eslint for all packages

### Patch Changes

- db57144: enable unit tests in checks workflow
- deba441: add vitest configs to all workspaces

## 1.2.0

### Minor Changes

- 6378850: Added Docs Publishing and updated README files.

## 1.1.0

### Minor Changes

- 6c8d2c8: Repo setup changes:
  - rename repo from `simbos-configs` to `packages`
  - add vitest setup
  - set some pnpm options
  - create pnpm catalog entries for all dependencies
  - set typedoc router settings to 'kind-dir'
  - improve folder structure of `src` folders for all packages
  - remove deprecated `npm-check-updates` scripts from root package.json

## 1.0.0

### Major Changes

- fb86c78: Initial Release
