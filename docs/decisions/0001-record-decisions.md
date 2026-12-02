# 0001: Record Decisions

- **Status:** accepted
- **Date:** 2026-12-01

## Context

Many rules of this repository have reasons that are not obvious from the code,
such as why a package writes its output outside `dist/` or why a stricter lint
rule is a major release. The reasons were spread across commit messages,
changelogs, and runbooks, or not written down at all.

## Decision

Every basic decision about the repository gets a decision record in
`docs/decisions/`, in the format described in the [README](README.md) of that
folder. The pages of the documentation state the rules and link the records for
the reasons.

## Alternatives

- Reasons only in commit messages and changelogs: hard to find and impossible to
  review as a whole.
- Reasons on the pages: mix the rules with their history and make the pages
  long.

## Consequences

Basic decisions take a little longer. In return, every rule can be traced back
to its reason, and the pages stay short. Records written after the fact use the
date of the change that introduced the decision.
