# Continuous Integration

Six GitHub Actions workflows check every change and carry a merge from `main` to
npm and GitHub Pages. They hand over to each other with `gh workflow run` and
the full SHA of the commit, so that every step works on exactly the commit that
the previous one checked.

## Workflows

| Workflow                                                  | Trigger                                              | Does                                                                                     |
| --------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Checks](../.github/workflows/checks.yml)                 | pull requests and pushes to `main`                   | Builds, tests, and checks; requires changesets; dispatches Release or CodeQL on `main`.  |
| [Release](../.github/workflows/release.yml)               | dispatched by Checks                                 | Applies the changesets and pushes a signed release commit with one tag per workspace.    |
| [GitHub Release](../.github/workflows/github-release.yml) | a pushed release tag                                 | Builds and packs the workspace and publishes a GitHub release with archive and checksum. |
| [Publish](../.github/workflows/publish.yml)               | a published GitHub release                           | Verifies the archive and publishes it to npm with provenance, unless it is private.      |
| [Docs](../.github/workflows/docs.yml)                     | dispatched by GitHub Release for `packages-typedocs` | Deploys the verified pages of the release to GitHub Pages.                               |
| [CodeQL](../.github/workflows/codeql.yml)                 | pull requests, weekly, and dispatched by Checks      | Scans the code.                                                                          |

Dispatched runs of the Release and CodeQL workflows run only when the previous
workflow on `main` dispatched them; manual runs are skipped. Retry a failed run
with "Re-run", which keeps the original actor.

## Checks

The Checks workflow builds all packages and runs the same two Turbo runs as
[`preflight`](tooling-and-checks.md#preflight).

- Pull requests must add a changeset, except Dependabot updates of workflows.
- In pull requests that change only files in workspaces and `.changeset/`, the
  ESLint, type, and archive checks run only for the affected packages and their
  dependents (`--affected`); all other runs check everything.
- Pull requests restore the Turbo cache of the latest run on `main`, so
  unchanged checks come from the cache. Merges to `main` start without a cache,
  check everything, and save a fresh cache. Release commits reuse the cache of
  the merge they release, since they change only versions, changelogs, and
  changesets.
- Drafts skip the sites, such as TypeDoc, and the check "Base Must Be Released";
  both run once the pull request is ready for review.
- On `main`, a commit with unreleased changesets dispatches the Release
  workflow; all other commits dispatch CodeQL. A merge with changesets is thus
  scanned through its release commit instead of twice.

The release jobs install only what they run: the GitHub Release workflow the
tagged workspace with its workspace dependencies, the Release workflow its
tools; Publish and Docs install nothing.

## Flow

The diagram shows a push to `main` with changesets, from the checks to npm and
GitHub Pages.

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
    BuildPackages["👷 Build Packages<br>and Sites"]
    RunTests["👨‍🔬 Run Tests"]
    RunChecks["👨‍🏫 Run Checks"]
    ChecksPassed{"✅ All Checks<br>Passed?"}
    Changesets{"📄 Unreleased<br>Changesets?"}
    ReleaseEventDispatch["🎉 Dispatch<br>Release Workflow"]

    direction TB
    PushToMain --> BuildPackages
    BuildPackages --> RunTests
    RunTests --> RunChecks
    RunChecks --> ChecksPassed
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
