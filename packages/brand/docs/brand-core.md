# Brand Core

> **Status:** Accepted.  
> Every later design decision is measured against this document.  
> Changes are recorded in [`decisions/`](decisions/README.md).

## Purpose

The brand gives the work that Simon Lepel publishes as Simbo a consistent
identity. It exists to give the work a finished form, not to promote its author.
Like a maker's mark on a tool, it says who made something and that it was made
with care.

## Names

- **Simon Lepel** is the person: imprints, licenses, copyright, anything formal.

- **Simbo** is the name under which the work is published: handles, domains,
  projects, everything public. As a handle it is written `simbo`.

- **The artwork** belongs to both names alike: it is neither initials nor a
  monogram. It stands for the work; the avatar stands for the person
  ([system](system.md#avatar-and-artwork)).

## Positioning

Simbo is the name under which Simon Lepel builds the things other software
stands on: tools, packages, and automation that work well and make sense. Every
detail is decided with care, from foundation to finish, and the work is left to
speak for itself.

Projects outside this focus, such as games, are part of the work too and take a
position like any other project, generic by default
([system](system.md#brand-architecture)).

The positioning guides decisions and is not used as a slogan.

## Who Meets the Brand

The brand has no target group to win over. It is met by people who come across
the work: developers using a package or an action, and people reading a README
or visiting `simbo.de`. All of them should find the same quiet, consistent
quality without the brand addressing them.

## Values

| Value            | Instead of    | In practice                                                                                |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------ |
| **Care**         | Haste         | Every detail is decided, in code and in design alike, including the ones nobody asked for. |
| **Reliability**  | Convenience   | Least privilege, verified releases, tested behavior, and errors that explain themselves.   |
| **Longevity**    | Trends        | Things are maintained or retired properly, never left to rot.                              |
| **Independence** | Herd behavior | Own judgment and own tools where they are better, not for show.                            |
| **Clarity**      | Showiness     | Plain structure, plain words, nothing that needs to be decoded.                            |

The drive behind all five is the joy of building: making something work well
because it is satisfying to do so.

## Character

- **Surface:** strict, matter-of-fact, precise, serious, professional. This is
  what everyone sees first.

- **Undercurrent:** play. The pleasure of making something absurdly well, an
  unusual idea where a conventional one would have done, a detail that is more
  careful than it needs to be. It carries a quiet confidence: the work does not
  claim to be good; it shows it.

- **Dosage:** Play is never what is seen first, but it rewards a second look. It
  shows in the degree of care, never in the volume. If it needs to be pointed
  out, it is too loud.

## Tone of Voice

- **Neutral:** Texts describe the thing, not the author or the reader. The first
  person appears only where a personal statement is needed, such as the reason a
  project exists.

- **Plain:** short sentences, concrete words, no marketing language, no
  superlatives, no hype.

- **Dry:** Humor is allowed in passing, never as the point of a text and never
  at anyone's expense. Function comes first.

- **English:** Everything public is written in American English.

- **Emojis:** where they add meaning or recognition, never as decoration. None
  in headings, except one project emoji in the H1 of an independent project's
  README ([0009](decisions/0009-emojis-where-they-fit.md)).

| Instead of                                                       | Write                                                      |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| 🚀 The ultimate blazing-fast solution for all your config needs! | Shared Prettier configuration for my projects.             |
| I'm super excited to announce my brand new action!               | Creates signed commits through the GitHub API.             |
| Just run it and everything magically works ✨                    | Run `pnpm run preflight` to check formatting and spelling. |

## What the Brand Is Not

- **Not personal:** no biography, no employer, no career, no opinions. Whoever
  wants to know more can ask.

- **Not promotional:** no calls for attention, no follower counts, no
  self-description as an expert.

- **Not of its time:** no reference to terminals, code syntax, current tools, or
  technology trends. It must survive every redesign and every shift in
  technology.

- **Not loud:** no mascots, gradients, 3D, shadows, or a startup or crypto look.
  Bot avatars are account pictures, not mascots ([system](system.md#bots)).

## Do's and Don'ts

| Do                                                                                      | Don't                                             |
| --------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Let the quality of the work speak                                                       | Claim quality in words                            |
| Keep structure and wording consistent across projects                                   | Reinvent the format for every repository          |
| Hide play in details that reward attention                                              | Put jokes, memes, or GIFs where people look first |
| Retire outdated projects visibly and cleanly                                            | Leave them looking current                        |
| Use C44 as a ground only for the avatar, the bot avatars, app icons, and brand graphics | Use red as a background for anything else         |
| Prefer one carefully made element over several quick ones                               | Add elements because there is space for them      |

## Criteria for Design Decisions

Every proposal for artwork, color, typeface, template, or text is checked
against these questions before it is shown:

1. Is every detail decided carefully?

2. Will it still look right in 10 years and after a redesign of every site that
   uses it?

3. Is it clear without explanation?

4. Is it serious at first sight, and does it reward a second look?

5. Does it show the work instead of the person?

6. Does it avoid everything listed under "What the Brand Is Not" and in
   [0003](decisions/0003-timeless-and-neutral.md)?

7. Does it complement the avatar instead of competing with it?

## References

Brands, products, and designs whose attitude fits, fits in part, or does not
fit, and the principles for the artwork derived from them, are collected in
[references](references.md)
([0004](decisions/0004-references-for-the-artwork.md)).
