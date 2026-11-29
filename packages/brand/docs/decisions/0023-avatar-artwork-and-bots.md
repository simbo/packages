# 0023: Avatar, Artwork, and Bots

- **Status:** accepted
- **Date:** 2026-11-17

## Context

The brand has two images: the avatar for the person and the artwork for the work
([0002](0002-avatar-stays-as-is.md),
[0015](0015-symbol-a-disc-cut-and-shifted.md)). Pages such as the GitHub profile
or `simbo.de` show both, and the bots of the GitHub Apps appear next to people
in pull requests and commits. Images and bots need rules, so neither image
competes with the other. How projects show the brand is decided in
[0024](0024-brand-architecture.md).

## Decision

**Roles:** The avatar shows the person: profile pictures, "about" sections,
author bylines, speaker slides. The artwork stands for the work: headers,
favicons, footers, social previews, organizations, and graphics.

**Together on one page:** Both may appear on the same page, in their roles. Per
area, one of them leads; the other stays small or appears elsewhere on the page.
They never stand side by side as a pair of equal signs, and the avatar never
sits in or on a lockup. Neither the symbol nor the lockup is ever placed into
the avatar.

**Bots:** The bots of the apps, `simbo[bot]` and `simbo-actions[bot]`, act for
the work but appear next to people in pull requests and commits. So they keep
figures: robots, told apart by their shape. They are shown by their heads alone,
so they stay legible as small app icons. They are made in the style of the
avatar, an ink drawing in grayscale on C44, without quoting features of the
owner. The figures may be generated: bot avatars are not artwork, so the rule
for hand-built artwork does not apply.

Bot avatars are account pictures, not signs or mascots of the brand, so the rule
against mascots ([0003](0003-timeless-and-neutral.md)) does not apply to them.
They appear as the pictures of their accounts and where others refer to the
bots. Their files live in `bots/` of the brand and are checked like the avatar.

**Names:** Handles, repositories, and packages stay lowercase, as in
[conventions](../conventions.md#naming). Display names may read as names, such
as Simbo’s Actions for the organization `simbo-actions`.

## Alternatives

- Never showing the avatar and the artwork on the same page: too strict;
  profiles and personal websites need both.

- The avatar as favicon of every page of `simbo.de`: it is barely legible below
  64px, and most pages stand for the work.

- The symbol as avatar of the bots: consistent, but bot and organization could
  no longer be told apart.

- Bots with the flat cap and sunglasses of the previous avatar: quote an image
  the brand no longer uses.

- Lowercase display names everywhere: consistent, but stiff where a name is read
  as a name.

## Consequences

The favicons of the avatar are an option for pages with a direct relation to the
owner as a person. Examples are the start page of the personal website or its
"about" page. There, the avatar may fall below its minimum size. Every other
page uses the icons of the symbol.

The artwork and the avatar meet only in defined roles, which the integration
phase applies to the GitHub profile, `simbo.de`, and the organizations.
