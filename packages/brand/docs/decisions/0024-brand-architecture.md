# 0024: Brand Architecture

- **Status:** accepted
- **Date:** 2026-11-18

## Context

Not every project of the owner shows the brand in the same way. Infrastructure
such as the actions and the packages is the brand through and through. Tools and
libraries often have no identity of their own and need none. Some projects, such
as a game or a calculator for a game, have a face of their own. Earlier drafts
grouped projects into "families" and "projects of their own". The term was
unclear, and it left open how much of the brand a project may mix with something
of its own. Projects need a clear line, without lists of members or criteria the
owner has to keep up.

## Decision

**Three positions:** Every project of the owner takes one position on the brand,
from the most to the least branded:

- **Branded:** The project shows the brand: the symbol before its title, the
  icons of the symbol, and the branded social preview.

- **Generic:** The project has no identity of its own and carries no part of the
  artwork but the lockup; a website under `simbo.de` inherits the icons of its
  host. Its social preview looks like GitHub: the colors of Primer, set in the
  typefaces of the brand.

- **Independent:** The project brings a complete brand of its own and carries
  the lockup as the maker's mark.

**Default:** A project is generic unless the owner makes it branded or it brings
a complete brand of its own. Which project takes which position is decided case
by case; the guides keep no lists and no criteria.

**Lockup:** the symbol and the wordmark side by side, as the maker's mark. It
stands at the end of the README at the root of every repository and every
package, whatever its position, and of the profile READMEs. It also stands in
the lower-right corner of generic graphics and of the social previews of
independent projects. "Simbo" is the name under which the work is published, so
the lockup closes every such README, every generic graphic, and the social
preview of every independent project. Branded social previews show the symbol in
their title instead.

**Branded title:** the symbol with the name of a branded project, set in Source
Sans 3, as in its social preview.

**Branded projects:**

- The title of the README is the symbol, a space, and the name. A name that is
  only a common word, such as actions, packages, or brand, reads "Simbo’s …", as
  in Simbo’s Actions. So does a name that says nothing about the project: the
  profile repository `simbo` is shown as Simbo’s GitHub Profile, such as in its
  social preview. Its README is the content of the profile page and an exception
  to the rules for READMEs ([conventions](../conventions.md#readme)). A project
  with a name of its own keeps it.

- No emoji or icon of its own, no header graphic.

- The icons of the symbol as favicon and the square app icon as the avatar of
  its organization, where it has one.

- The branded social preview: the branded title, the description, and the
  address, in white on C44.

**Generic projects:**

- The title of the README is the name alone: no symbol, no emoji, no icon, no
  header graphic, neither of its own nor of the brand.

- The generic social preview, light by default or dark: the name, the
  description, and the address in the colors of Primer. The lockup stands in the
  lower-right corner, ink on light, light on dark.

- No favicon of its own: a generic website lives under `simbo.de`, GitHub Pages
  included, and uses the icons of the symbol. A project with a domain of its own
  is branded or independent.

- No organization of its own; an organization is branded or independent.

**Independent projects:** A project is independent only with a complete brand of
its own; anything less makes it generic. The minimum:

- a name of its own, without "Simbo’s"

- an icon or logo of its own, drawn, legible at 16px, borrowing nothing from the
  symbol or its construction; an emoji is not enough

- a primary color of its own, never C44; a red only if it is far enough from C44
  to call up no association with it

- applied in every medium, such as its social preview, its favicon, and its
  organization's avatar; its README may show its icon or a project emoji before
  the title

- written down in the project, where and how the project decides; a typeface of
  its own is optional

It never shows the symbol before its title and never uses C44. Its social
preview follows its own design and carries the lockup in the lower-right corner.
The lockup takes ink or light by the ground, on pictures also white, never C44,
with a contrast of at least 3:1. A header graphic in its own design is up to the
project.

**Units:** The position belongs to the README at the root of a repository or of
a package. What goes with it shares the position: its organization, its avatar,
its social preview, and its website. A package takes a position of its own, but
never a higher one than its repository. A branded repository may hold branded,
generic, and independent packages, a generic repository generic and independent
ones, and an independent repository only independent ones.

**Social previews:** made for GitHub, 1280 × 640px, built from data: the name,
the description, and the address without protocol. No version. The rules apply
to every social preview until another platform needs other formats.

- The text stands left-aligned, 120px from the left and right edges. Branded
  previews center it, 12px above the middle, but never closer than 120px to the
  upper edge. Generic previews start it 120px below the upper edge and may move
  it up, to 80px, to keep the space above the lockup free.

- The name is set in Source Sans 3 Semibold at a cap height of 72px. A long name
  steps down to 64, 56, and 48px, then breaks onto two lines where they are most
  even, after a space or a hyphen.

- The description is set in Source Sans 3 Regular at a cap height of 26px (40px
  type), in at most two lines. It steps down once when it or the block does not
  fit. Branded and generic previews show no emojis. The address always stays
  smaller than the description.

- The address is set in Fira Code Medium at a cap height of 22px. A long address
  may reach to 80px from the right edge, then steps down to 20 and 18px.

- The lockup of generic and independent previews is 36px high and 80px from the
  right and lower edges, with twice its height free above it. The text moves up
  to keep it free.

- The picture of an independent project is 2:1 and at least 1280 × 640px. The
  tone of its lockup keeps a contrast of at least 3:1 to every pixel under it
  and its clear space; otherwise the picture changes.

- What still does not fit fails the build; the text gets shorter, the preview
  does not adapt.

Until a generator makes them, previews of every position are made on request
from these rules and kept in this repository, independent ones with their
pictures.

**Generic graphics are not brand graphics:** They follow Primer, whose colors
are not colors of the brand ([0005](0005-brand-color-c44.md)), and carry the
lockup. Their colors come from the tokens of Primer Primitives, major version
11, read by the build.

**The wordmark and set text:** The wordmark is never combined with set text into
a name, a title, or a sentence. In a layout with text, the lockup keeps its
clear space and stands apart.

## Alternatives

- Families and projects of their own: unclear terms, and no rule against mixing
  the brand with something of a project's own.

- Two positions, branded and independent: every project without a face of its
  own would need one, or take the full brand.

- Branded as the default: binds every small tool to the look of the brand.

- "Simbo’s" before every branded name: a project with a name of its own loses
  it.

- "Plain", "neutral", or "unbranded" for the generic position: "neutral" is
  taken by the neutral tones and the voice; "unbranded" is wrong, since the
  project carries the lockup.

- The symbol alone in the corner of graphics: barely understood without the
  name.

- C44 for the lockup on generic previews: two strong accents next to the blue of
  Primer, and C44 is the sign of branded projects.

- The colors of Primer as constants: they would drift from Primer unnoticed.

- A header graphic for branded READMEs: large headers push the content down; the
  symbol before the title is enough.

- The version in the social preview: the preview is uploaded by hand and would
  be outdated with the next release.

## Consequences

Projects show the brand in three clear ways, and none mixes the brand with
something of its own. Most projects need no design work: they are generic.

The packages of the monorepos Simbo’s Packages and Simbo’s Actions are generic
by default, so their READMEs lose the symbol before the title. The monorepo of
Simbo’s Actions fills the repositories of its organization, one per action,
which are generic by default as well.

The families, their lockups, and their social previews are gone; the actions and
the packages are branded projects.

A change of Primer's colors fails the check of the graphics, so it is noticed
and decided.

The lockup in the corner of a preview shrinks below the minimum size of the
lockup when feeds scale the preview down; it is accepted there as the maker's
mark.
