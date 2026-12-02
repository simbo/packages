# 0007: Types in Type Files

- **Status:** accepted
- **Date:** 2026-11-30

## Context

Types declared next to the implementation can only be imported from a module
that also contains runtime code.

## Decision

Types (`interface`, `type`) are declared in type files, named `<name>.types.ts`,
or `*.interface.ts` where a package already uses that naming, never in
implementation files.

## Alternatives

- Types next to the code that uses them: shorter files, but type imports pull in
  runtime modules.

## Consequences

Types can be imported as types only. A module with types gets a second file.
