# 0010: Neutral Voice and Title Case

- **Status:** accepted
- **Date:** 2026-11-15

## Context

Existing texts mix neutral descriptions, imperative steps, "we", "you", and "I",
and use both Title Case and sentence case in headings, sometimes within one
repository.

## Decision

Texts are written in a neutral voice and use the imperative for steps. "You"
appears only where something is personal to the reader, such as their settings
or home folder. "I" appears only for personal statements, such as the reason a
project exists or a project that belongs to one person, and never for opinions.
"We" is not used: there is one author. Texts use full forms, never contractions
such as "don't".

Headings, titles, and quoted section names use Title Case; everything else uses
sentence case.

Simbo is a name and is capitalized like any other. The lowercase form is the
handle, written as code, and the wordmark, which shows the handle and has the
alt text "simbo".

The details are in the [writing guide](../writing.md).

## Alternatives

- Addressing the reader as "you" throughout: friendlier, but turns documentation
  into conversation.

- "We" as the voice of the project: suggests a team that does not exist.

- Sentence case for headings: common in current design systems, but not the
  established habit.

- Contractions, as the style guides of Google and Microsoft recommend: they
  sound more natural but less neutral. A "not" stands out more than "n't", which
  matters in warnings and for readers who are not native speakers.

- `simbo` in lowercase everywhere, like the wordmark: Simbo is also how the
  author is addressed, and a name in lowercase reads as a handle, not as a name.

## Consequences

Texts describe the thing, not the author or the reader. Existing repositories
are aligned in the integration phase.
