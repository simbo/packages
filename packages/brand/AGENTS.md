# Rules for Assistants

The personal brand of Simon Lepel (Simbo), the workspace of `@simbo/brand`. The
rules of the repository in [`../../AGENTS.md`](../../AGENTS.md) apply; these add
to them. Read [`README.md`](README.md) and the [roadmap](docs/roadmap.md) first.
Change this file only when the owner asks for it; keep it short.

## Brand Work

- Work strictly in the phases of the roadmap.
- Measure every design decision against the brand core and record every basic
  decision in `docs/decisions/` (see its README for the format).
- Never change accepted decisions silently; supersede them with a new record.
- The brand speaks through the work; it tells nothing of the owner's private
  background.
- The avatar stays as it is. Never change its exports in
  `avatar/source/exports/` or its masters in `simbo/brand-sources` without the
  owner's consent. Scripts and tests in `src/avatar/`, and texts and generated
  files in `avatar/`, are handled like everything else.
- Final artwork is clean, hand-built SVG. AI image generators are a source of
  ideas at most.
- Masters and raw files of the avatar and the bots live in the archived
  repository `simbo/brand-sources`. The exports the builds need and every other
  graphic source stay here, next to what is built from them.

## Changes and Checks

- Changes to the files of the brand kit, the guide, the decisions, the usage
  policy, and the license reach users of the brand, so their changeset is for
  `@simbo/brand`.
- Run `pnpm run generate` after changing a source, and commit what it builds;
  `pnpm run check` fails while a generated file is out of date.
