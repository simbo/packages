# System

> **Status:** Accepted.  
> Decided in [0023](decisions/0023-avatar-artwork-and-bots.md),
> [0024](decisions/0024-brand-architecture.md), and
> [0025](decisions/0025-automation-acts-as-the-bots.md).

How the avatar, the artwork, the projects, and the bots work together.

## Avatar and Artwork

| Image                 | Stands for | Where                                                                |
| --------------------- | ---------- | -------------------------------------------------------------------- |
| [Avatar](avatar.md)   | The person | Profile pictures, "about" sections, author bylines, speaker slides   |
| [Artwork](artwork.md) | The work   | Headers, favicons, footers, social previews, organizations, graphics |

Where the avatar would fall below its [minimum size](avatar.md#minimum-size),
the symbol takes its place, also for the person. Favicons of pages about the
person and account pictures that a platform scales down are the exceptions.

Both may appear on the same page, in their roles. In each area, one of them
leads:

- **GitHub profile:** The profile picture is the avatar. The profile README
  closes with the lockup, without a second avatar next to it
  ([conventions](conventions.md#symbol-and-lockup-in-readmes)).

- **`simbo.de`:** The header carries the lockup and the favicon the symbol; the
  avatar stands in the content, such as the introduction or an "about" section.
  Pages about the person, such as the start page, may use the
  [favicon of the avatar](avatar.md#favicon) instead.

- **Slides:** The avatar is on the speaker slide, the lockup small in the
  footer.

Never:

- the avatar and the lockup side by side as a pair of equal signs
- the avatar in or on a lockup, or in place of the symbol
- the symbol or the lockup placed into the avatar

## Brand Architecture

Every project takes one of three positions on the brand
([0024](decisions/0024-brand-architecture.md)), from the most to the least
branded. A project is generic unless it is made branded or brings a complete
brand of its own.

| Position    | Shows                              | Examples                                        |
| ----------- | ---------------------------------- | ----------------------------------------------- |
| Branded     | The brand: symbol, icons, C44      | Simbo’s Actions, Simbo’s Packages               |
| Generic     | No identity of its own; the lockup | Tools and libraries without a face of their own |
| Independent | A brand of its own; the lockup     | Magawa, Anno2070Rechner.de                      |

| Element                  | Branded                           | Generic                        | Independent                 |
| ------------------------ | --------------------------------- | ------------------------------ | --------------------------- |
| Title of the README      | Symbol and name                   | Name alone                     | Own name, own icon or emoji |
| Lockup at the README end | Yes                               | Yes                            | Yes                         |
| Header graphic           | No                                | No                             | Up to the project           |
| Social preview           | Branded, white on C44             | Generic, Primer light or dark  | Own design with the lockup  |
| Favicon                  | Icons of the symbol               | Icons of the symbol, inherited | Its own                     |
| Organization and avatar  | Square app icon, where it has one | None                           | Its own                     |
| C44                      | Yes                               | Only in the inherited icons    | Never                       |

The **lockup**, symbol and wordmark side by side, is the maker's mark. It closes
the README at the root of every repository and every package and the profile
READMEs ([conventions](conventions.md#symbol-and-lockup-in-readmes)). It stands
in the lower-right corner of generic graphics and of the social previews of
independent projects ([graphics](graphics.md)).

The positions apply to projects of Simbo. Forks keep the README and the graphics
of their origin, and contributions to repositories of others carry no element of
the brand. A project handed over to others removes the lockup. A project that
changes its position changes its title, social preview, favicon, and
organization together.

### Branded

- The title is the symbol and the name. A name that is only a common word reads
  "Simbo’s …", such as Simbo’s Actions; a name of its own stays as it is.

- No emoji in the title, no icon, and no header graphic of its own.

- The branded [social preview](graphics.md#github-social-previews): the branded
  title, the description, and the address in white on C44.

- The [icons of the symbol](artwork.md#icons) as favicon.

Setting up the organization of a branded project:

1. Name the organization with the display name, such as Simbo’s Actions.

2. Add a [description](conventions.md#description).

3. Upload the [organization avatar](graphics.md#organization-avatar).

4. Add a [profile README](conventions.md#readme) as `profile/README.md` in the
   repository `.github`.

5. Upload to each repository the
   [social preview](graphics.md#github-social-previews) of its position.

6. Create its app with a bot avatar of its own ([bots](#bots)) and install it on
   the organization.

### Generic

- The title is the name alone: no symbol, no emoji, no icon.

- The generic social preview: the name, the description, and the address in the
  colors of Primer, light by default or dark, with the lockup in the corner.

- No favicon of its own. A generic website lives under `simbo.de`, GitHub Pages
  included, and uses the icons of the symbol. A project with a domain of its own
  is branded or independent.

- No organization of its own.

### Independent

A project is independent only with a complete brand of its own; anything less
makes it generic. The minimum:

- a name of its own, without "Simbo’s"

- an icon or logo of its own, drawn, legible at 16px, borrowing nothing from the
  symbol or its construction; an emoji is not enough

- a primary color of its own, never C44; a red only if it is far enough from C44
  to call up no association with it

- applied in every medium, such as its social preview, its favicon, and its
  organization's avatar; its README may show its icon or a project emoji before
  the title

- written down in the project; a typeface of its own is optional

It never shows the symbol before its title and never uses C44. Its social
preview carries the lockup in the lower-right corner, 36px high
([graphics](graphics.md#lockup)). The lockup stands apart from the project's own
name and logo, with its clear space. In READMEs, it is the file from
[`graphics/readme/`](../graphics/readme/), which switches between ink and light.
Elsewhere, it takes ink or light by the ground, on pictures also white, never
C44, with a contrast of at least 3:1 ([graphics](graphics.md#lockup)).

Other graphics, such as a header, may carry the lockup, at no less than its
minimum size.

### Packages

The position belongs to the README at the root of a repository or of a package,
with its organization, avatar, social preview, and website. A package takes a
position of its own, but never a higher one than its repository. A branded
repository may hold branded, generic, and independent packages, a generic
repository generic and independent ones, and an independent repository only
independent ones. The packages of Simbo’s Actions and Simbo’s Packages are
generic by default. Repositories in the organization of a branded project take a
position of their own like packages; they are generic by default.

### The Wordmark and Set Text

The wordmark is never combined with set text into a name, a title, or a
sentence. The wordmark followed by a project name in Source Sans 3 is misuse;
the branded title sets the full name next to the symbol alone. In a layout with
text, such as a social preview, the lockup keeps its clear space and stands
apart.

## Bots

The bots of the GitHub Apps have robot figures as avatars, so they can be told
apart from people and organizations in pull requests and commits.

| Bot                  | App             | Figure                                                    | Acts in                                 |
| -------------------- | --------------- | --------------------------------------------------------- | --------------------------------------- |
| `simbo[bot]`         | `simbo`         | The veteran                                               | The repositories of the account `simbo` |
| `simbo-actions[bot]` | `simbo-actions` | The technician: mechanic, administrator, network engineer | The organization `simbo-actions`        |

`simbo[bot]` acts only in the repositories of the account. Every organization of
a branded project has an app and a bot of its own, such as `simbo-actions[bot]`
for Simbo’s Actions. A new bot gets a figure of its own, told apart from the
others by its outline at 24px. An independent organization decides its own
automation identity, without C44.

Both run workflows, checks, releases, and maintenance. Their figures are
long-serving, experienced colleagues who do their job without fuss and now and
then drop a dry remark. Gruff but never hostile, never cute. This describes the
figures; what the bots write follows the [writing guide](writing.md).

Automation acts as a bot, the way a person would
([0025](decisions/0025-automation-acts-as-the-bots.md)). Commits, tags,
releases, and comments that a workflow creates carry the name, the email, and
the avatar of the bot.

- **Name:** `<APP>[bot]`, such as `simbo[bot]`.

- **Email:** `<USER_ID>+<APP>[bot]@users.noreply.github.com`; GitHub links it to
  the account and shows its avatar. `<APP>` is the slug of the app, `<USER_ID>`
  the numeric ID of its bot account.

- **Commits and tags:** created via the GitHub API, so they are verified.

Security sets the limits: a bot's token is used only where its secret is safe,
in a job that runs no third-party code. It is used only on `main` or release
tags, and never for a pull request. Where that is not possible, the job uses the
workflow's `GITHUB_TOKEN` and appears as `github-actions[bot]`. Where GitHub
sets the identity, such as for Dependabot, it stays.

Bot avatars are account pictures, not artwork or mascots of the brand. They
appear as the pictures of their accounts and where others refer to the bots, as
the [usage policy](../BRAND-USAGE.md) allows.

- Robots, never people

- In the style of the [avatar](avatar.md): ink, grayscale, on C44

- Told apart by their figure, not by color or badges

- The head alone, so the bot stays legible as a small app icon with a margin
  around it

- No features of Simon Lepel, such as clothes or glasses

- Built and checked like the avatar ([build](../bots/source/README.md),
  [sources](https://github.com/simbo/brand-sources/blob/main/bots/source/README.md));
  unlike the avatar, the figures are generated and not traced

| File                         | Use                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `bots/<BOT>-large.png`       | Logo of the GitHub App, square 1024px; GitHub shows it as the picture of the bot |
| `bots/<BOT>.png`             | Where others refer to the bot, square 512px                                      |
| `bots/<BOT>-round.png`       | The same, round, where the crop is up to the layout                              |
| `bots/<BOT>-large-round.png` | The same, round 1024px                                                           |

`<BOT>` is `simbo-bot` or `simbo-actions-bot`.

## Names

- Handles, repositories, and packages are lowercase kebab-case
  ([conventions](conventions.md#naming)).

- Display names are written as proper names: the organization `simbo-actions` is
  shown as Simbo’s Actions. A name that says nothing about the project, such as
  the profile repository `simbo`, gets a display name that does, such as Simbo’s
  GitHub Profile. The profile repository `.github` of an organization is shown
  as the display name of the organization with "Profile", such as Simbo’s
  Actions Profile.

- **Simbo** is the name under which the work is published, **Simon Lepel** the
  person ([brand core](brand-core.md#names)).
