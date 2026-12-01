# 0002: Documentation in `docs/`, Written for GitHub

- **Status:** accepted
- **Date:** 2026-12-01

## Context

The documentation for people was in a `README.md` of about 400 lines, next to
the runbooks. It described what to run, but rarely why the repository is built
the way it is. `docs/` was the output folder of TypeDoc until the API reference
moved into the site `sites/packages-typedocs`, which builds into its own
`dist/`.

## Decision

The documentation for people lives in `docs/`, top-down from the purpose of the
repository to the details, with a start page and one page per topic. The
decision records live in `docs/decisions/`.

The pages are Markdown as GitHub renders it. A site generator that renders them
later must support the same features; none is chosen now.

`README.md` stays the short entry with the generated packages count and a quick
start. The runbooks stay in `MAINTAINING.md` and `NPM_PUBLISHING.md` in the
root, where maintenance tooling and assistants expect them, and are linked from
the pages. Rules for coding assistants stay in `AGENTS.md`, apart from the
documentation.

## Alternatives

- Keep everything in `README.md`: too long to read, and no place for reasons.
- Move the runbooks into `docs/`: they are task lists that are expected in the
  root; the pages link them instead.
- Choose a site generator now: there is no need for a site yet, and plain
  Markdown keeps the choice open.

## Consequences

Links to sections of `README.md` move to the pages. The pages must use only what
GitHub renders, and file names must stay stable once published.
