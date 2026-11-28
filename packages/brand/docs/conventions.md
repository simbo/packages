# Conventions

> **Status:** Accepted.  
> Structure and naming of public projects.  
> Decided in [0011](decisions/0011-mit-license-with-first-year.md),
> [0012](decisions/0012-readme-structure-per-type.md), and
> [0013](decisions/0013-conventional-commits-and-changesets.md).  
> Texts follow the [writing guide](writing.md).

## Description

Every project has a single one-line description, used unchanged in three places:
the GitHub description, the tagline below the README title, and the
`description` in `package.json`.

- One line that says what the project is or does, ending with a period. It is a
  sentence that starts with a verb in the third person, such as "Creates …", or
  a noun phrase, such as "A monorepo …".

- No emojis and none of the [words to avoid](writing.md#words-to-avoid).

- Personal projects may say so: "My personal website."

| Instead of                                            | Write                                              |
| ----------------------------------------------------- | -------------------------------------------------- |
| A simple and lightning-fast GitHub Action to run Vale | Runs Vale for spell-checking in a workflow.        |
| 📦 A monorepo for my npm packages.                    | A monorepo for my npm packages.                    |
| A javascript library that encodes emojis              | Encodes emojis, and only emojis, as HTML entities. |

## README

A README serves visitors first: it leads with purpose and current capabilities
and links to deeper documentation instead of repeating it.

These rules apply to the README at the root of a repository and, in a monorepo,
to the README at the root of each package. READMEs of other folders and of the
brand kit are documents and follow the [writing guide](writing.md) only.

**Profile READMEs:** They are not READMEs of a repository but the content of a
profile page, so they are an exception to these rules. They are shown on the
profile page itself: the README of the repository `simbo` for the account, and
`profile/README.md` in the repository `.github` for every branded organization.
They start with their content, without the title and the description of a
repository README, and close with the lockup like every README at the root of a
repository. Their repositories keep their descriptions for GitHub and their
social previews.

Every README starts the same way:

```md
# <img alt="" src="<SYMBOL>" height="24"> <TITLE>

> <DESCRIPTION>

[BADGES]

<INTRO>
```

- `<SYMBOL>`: the URL or path of the symbol (see
  [symbol and lockup in READMEs](#symbol-and-lockup-in-readmes)), for branded
  projects only. Generic projects leave out the `<img>` and the space.
  Independent projects may put their own icon there, or a project emoji followed
  by one space, as the [writing guide](writing.md#emojis) allows.

- `<TITLE>`: the name of the repository or package; for a project with a display
  name, the display name, such as Simbo’s Packages
  ([system: names](system.md#names)).

- `<DESCRIPTION>`: the [description](#description).

- `[BADGES]`: the [badges](#badges), if any.

- `<INTRO>`: one short paragraph on what the project is and why it exists.

A status line, where a README has one, follows the tagline and the notice of a
[retired project](#retired-projects), before the badges.

After the intro, the sections depend on the project type and come in this order.
Optional sections are left out when they would be empty; no section says "None".

### Library

For npm packages of code.

1. **Features** (optional)
2. **Requirements**
3. **Installation**
4. **Usage**
5. **API** (optional)
6. **Related Packages** (optional)
7. **License**

### GitHub Action

1. **How It Works** (optional).

2. **Usage:** a complete workflow example with a pinned version.

3. **Inputs:** a table of Name, Required, Default, and Description.

4. **Outputs:** a table of Name and Description. When there are none: "This
   action has no outputs."

5. **Permissions:** the token permissions the action needs, and why.

6. **Limitations** (optional).

7. **License**.

### App

For websites, tools, and games.

1. **Features** (optional).
2. **Usage:** how to open or start it.
3. **Development**.
4. **Hosting and Releases** (optional).
5. **License**.

### Monorepo

1. **Packages:** a generated list with name, description, and version.
2. **Development**.
3. **License**.

### Personal Setup

For dotfiles, servers, and other setups made for one person.

1. **Setup**
2. **Usage** (optional)
3. **Files** (optional)
4. **License** (optional)

A README that fits no type, such as that of the brand, keeps the start,
Development, and License, and chooses the sections between them.

### Development

The Development section has the same subsections in every type, followed by
subsections of its own where needed:

1. **Requirements:** Node.js and pnpm versions.

2. **Setup:** clone and install.

3. **Checks:** how to run tests and checks, usually `pnpm run preflight`.

In a monorepo, the Development section of a package leaves Requirements and
Setup to the README of the monorepo and links to it.

## Badges

Badges show state that a reader cannot see at a glance. They sit below the
tagline, in this order, and only where they apply:

1. CI status of the default branch
2. Published version (npm or GitHub release)
3. Coverage, only where it is measured and meaningful

Not used: license (stated at the end), repository visibility, dependency counts,
downloads, stars, or any badge that only decorates.

## Symbol and Lockup in READMEs

The README at the root of a repository carries the symbol and the lockup small,
by the position of the project ([system](system.md#brand-architecture)), so the
name stays the main thing. In a monorepo, so does the README at the root of each
package. READMEs of other folders carry neither the symbol nor the lockup,
except the profile READMEs, which close with the lockup
([profile READMEs](#readme)). The README of the brand kit, the page of its
package on npm, carries the symbol in its title and closes with the lockup.

**Symbol before the title:** the title symbol. It is the symbol in C44 with a
gap of 0.14 of its height built in on the right, as wide as the cut in the disc.
It stands 24px high in the Markdown H1, with an empty `alt` and one space before
the title. Only branded projects use it.

**Lockup:** in the color of text, 24px high, linked to `https://simbo.de`, as
the very last line of the README, after a thematic break (`---`). Used in the
README of every repository and package, whatever its position.

Both files are in [`graphics/readme/`](../graphics/readme/). The symbol in C44
works on light and dark pages alike ([color](color.md#contrast)). The lockup
switches between ink and light with the color scheme, which may be that of the
viewer's system rather than of the page, depending on the browser. Where the
theme of the page differs, such as a dark GitHub theme on a light system, it may
show in the wrong tone.

A README embeds them by their absolute URL on `simbo.de`, as soon as the
[website](roadmap.md#phases) provides it and wherever the platform allows
external images. Otherwise the repository keeps a copy, such as in `.github/`.
In the templates, `<SYMBOL>` and `<LOCKUP>` stand for that URL or path.

READMEs have no graphic headers. Independent projects may use a header in their
own design; the lockup stays at the end ([system](system.md#independent)).

## License

Open-source projects use the MIT license. The year is the year of the first
commit and is never updated
([0011](decisions/0011-mit-license-with-first-year.md)).

The License section is always the last section, and only the
[lockup](#symbol-and-lockup-in-readmes) follows it. Where a README has no
License section, the lockup follows the last section:

```md
## License

[MIT © Simon Lepel](https://simbo.mit-license.org/@<YEAR>)

---

<a href="https://simbo.de"><img alt="simbo" src="<LOCKUP>" height="24"></a>
```

`<YEAR>` is the year of the first commit. The `@` before it pins the year;
without it, the site shows a range up to the current year. `LICENSE.md` names
the same year.

A repository or package with content under more than one license lists one item
per kind of content, code first and content of others last. Each item has a bold
lead-in, the linked license, and the holder. The full texts follow in
`LICENSE.md`:

```md
## License

- **Code:** [MIT © Simon Lepel](https://simbo.mit-license.org/@<YEAR>).

- **Texts:**
  [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) © Simon
  Lepel.

- **Brand assets:** © Simon Lepel, all rights reserved; references to Simbo
  follow the
  [usage policy](https://github.com/simbo/packages/blob/main/packages/brand/BRAND-USAGE.md).

The full texts are in [`LICENSE.md`](LICENSE.md).
```

The item for brand assets applies only to a repository that holds brand assets.
Every other kind of content gets an item of its own, such as
`- **<KIND>:** <LICENSE> © <HOLDER>.`

## Naming

- Repositories and packages use lowercase kebab-case and describe what they do:
  `path-slashes`, `small-store`. Names that GitHub prescribes, such as the
  profile repository `simbo` and `.github`, and names that are only a common
  word get a display name instead ([system: names](system.md#names)).

- npm packages are published under the `@simbo` scope.

- GitHub Actions live in repositories of the `simbo-actions` organization, not
  under the personal account, so their names need no `-action` suffix. Existing
  standalone actions keep their names until they move or retire.

- Plugins and extensions follow the naming that their host software prescribes
  or recommends, such as `vite-plugin-<NAME>`.

- Organizations of branded projects, such as `simbo-actions`, follow the
  [system](system.md#branded).

## Commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org) with
a required scope. `@simbo/commitlint-config` checks the format and that a scope
is present.

- **Format:** `<TYPE>(<SCOPE>): <SUMMARY>`, such as
  `fix(git-changes): report correct rename paths`.

- **Type:** a type of Conventional Commits, such as `feat`, `fix`, or `docs`.

- **Scope:** in a monorepo, the folder of the package or workspace, such as
  `git-changes`. In a repository with one package, the area of the change, such
  as a top-level folder or a page of the documentation. `repo`, `release`, or
  `deps` for changes that belong to no single area.

- **Summary:** imperative, starting in lowercase, names in their own form, no
  period at the end.

- **Body:** optional. Explains why, when the summary cannot.

- **Breaking changes:** marked with `!` after the scope.

- **Release commits:** created by the release workflow as the bot of the
  repository, such as `simbo[bot]`. The message is
  `ci(release): <PACKAGE>/v<VERSION>`, one entry per released package, such as
  `ci(release): @simbo/git-changes/v1.1.0 @simbo/path-slashes/v1.0.1`, or
  `ci(release): v<VERSION>` in a repository with one package. `<PACKAGE>` is the
  full name of the package.

- **Release tags:** the same entries, one tag per released package:
  `<PACKAGE>/v<VERSION>`, or `v<VERSION>` in a repository with one package.

## Branches

Branch names are lowercase kebab-case with the commit type as prefix:
`feat/html-minifier`, `fix/rename-paths`.

Pull request titles follow the commit format.

There are no issue or pull request templates.

## Changesets

Every change that users notice gets a changeset
([Changesets](https://github.com/changesets/changesets)); the changelogs are
generated from them and never edited by hand.

- **Repositories with one package:** a changeset when users notice the change.
  Tooling, CI, tests, and development dependencies alone need none and make no
  release. A check decides by the paths of the pull request: every path not
  listed as tooling needs a changeset, so a new or forgotten path needs one too.

- **Monorepos:** a changeset for the package when its users notice the change:
  behavior, API, types, runtime dependencies, shipped documentation. Everything
  else, such as tooling, CI, or development dependencies, goes into the
  changelog of the repository itself, which a meta package of the repository
  keeps.

- **Several packages:** A change to several packages gets one changeset per
  package, each about its own package only. A changelog mentions other packages
  or the repository only where the context matters to its own package.

- Never an empty changeset.

- One topic per changeset. If the first sentence needs an "and" to join two
  topics, it becomes two changesets.

- The first paragraph is one sentence in the imperative that is readable on its
  own. Details follow as a list below it; a major changeset may describe its
  scope in a paragraph.

- Major changes and changes that can cause new errors end with a paragraph on
  migration or impact.

- The file is named after the topic, such as `update-p-queue.md`. A number as
  prefix may set the order of the entries within each bump type of the
  changelog.

```md
---
'@simbo/monorepo-utils': patch
---

Update `p-queue` to `^10.0.0`.

- `readWorkspaces()` reports only the workspaces that failed.
- Both functions reject a `concurrency` that is not a positive integer.
```

## Retired Projects

A project that is no longer maintained is archived on GitHub and says so at the
top of its README, directly below the tagline and before the badges:

```md
> [!IMPORTANT]  
> This project is no longer maintained. Use <SUCCESSOR> instead.
```

The second sentence is left out when there is no successor.
