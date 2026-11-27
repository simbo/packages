# 0025: Automation Acts as the Bots

- **Status:** accepted
- **Date:** 2026-11-18

## Context

Workflows create commits, tags, releases, and comments. With the workflow's
`GITHUB_TOKEN`, they appear as `github-actions[bot]`, the same for every
repository of every owner. The bots of the brand, `simbo[bot]` and
`simbo-actions[bot]`, have names and avatars of their own
([0023](0023-avatar-artwork-and-bots.md)). To act as a bot, a workflow needs the
private key of its GitHub App, a secret.

## Decision

**Identity:** What automation leaves visible, such as commits, tags, releases,
and comments, it creates as a bot of the brand, the way a person would. It
carries the name `<APP>[bot]`, the email
`<USER_ID>+<APP>[bot]@users.noreply.github.com`, and the avatar of the bot.
`simbo[bot]` acts only in the repositories of the account; every organization of
a branded project has an app and a bot of its own, such as `simbo-actions[bot]`.
An independent organization decides its own automation identity, without C44.
Commits and tags are created via the GitHub API, so they are verified.

**Limits:** Security comes before identity. The key of an app is used only where
it is safe: in a job that runs no third-party code, such as installed packages.
It is used only on `main` or release tags, and never for a pull request. Where
that is not possible, the job uses the workflow's `GITHUB_TOKEN`; an example is
the dispatch of the release by the checks, which a check of the actor guards.
Where GitHub sets the identity, such as for Dependabot or the build provenance,
it stays. Systems without identities for apps are left out where the effort is
not justified.

## Alternatives

- The workflow's `GITHUB_TOKEN` for everything: anonymous, the same in every
  repository, and its events start no further workflows.

- A personal token: acts as the owner, with far more access than a step needs.

- A machine user with its own account: needs credentials and two-factor
  authentication of its own and is harder to limit to single repositories.

## Consequences

Every repository of the brand needs the app installed and the environment
`release` with its key. The key is rotated every year. The workflows split
building and releasing into separate jobs, so that the key never meets installed
code.
