---
'packages-changelog': patch
---

Document how spelling findings are handled.

- New section "Spelling Findings" in `MAINTAINING.md`: `@simbo/cspell-config`
  should be useful for every project that uses it, so ordinary English words and
  common technical terms and abbreviations, including those that its users
  report, are added to `@simbo/cspell-dictionaries` with a minor changeset
  instead of rewording. Only words that make no sense in any other project stay
  in a project's configuration.
- "Adding a Package" and `AGENTS.md` point to it.
- `cspell.yml` no longer lists `Sindre` and `Sorhus`; the dictionaries know
  them.
