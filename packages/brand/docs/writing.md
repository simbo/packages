# Writing

> **Status:** Accepted.  
> Applies the tone of voice of the [brand core](brand-core.md) to every text
> written for others: READMEs, documentation, descriptions, changesets, and
> messages.  
> The [conventions](conventions.md) add the formats of descriptions, READMEs,
> commits, branches, and changesets.  
> Decided in [0008](decisions/0008-public-language-is-english.md),
> [0009](decisions/0009-emojis-where-they-fit.md), and
> [0010](decisions/0010-neutral-voice-and-title-case.md).

## Voice

- **Neutral:** Describe the thing, not the author or the reader.

- **Imperative for steps:** "Run `pnpm run preflight`." instead of "You can run
  `pnpm run preflight`."

- **"You" only for what is personal to the reader:** their settings, their home
  folder, their token.

- **First person only for personal statements:** "I", "me", and "my" appear for
  the reason a project exists. They also appear for projects that belong to one
  person, such as "My personal website." First-person statements never state
  opinions.

- **No "we":** There is one author.

- **Plain:** no marketing language, superlatives, or hype (see
  [words to avoid](#words-to-avoid)).

- **Dry:** humor in passing, never as the point and never at anyone's expense.

- **Full forms:** "do not" and "it is", never contractions such as "don't" or
  "it's". Quotes, fixed expressions such as "do's and don'ts", and text of code
  or interfaces keep their form.

## Language

All public texts are in American English: "organize", "color", "gray". CSpell
checks the spelling against its American English dictionary (see
[formatting](#formatting)).

### Names

Names are spelled the way their owners spell them, even at the start of a
sentence. Rephrase a sentence that reads badly that way.

| Write                         | Not                           |
| ----------------------------- | ----------------------------- |
| README                        | ReadMe, Readme                |
| GitHub                        | Github, github                |
| GitHub Actions, GitHub Action | Github actions, GitHub action |
| Node.js                       | node.js, nodejs, Node         |
| npm                           | NPM, Npm                      |
| pnpm                          | PNPM, Pnpm                    |
| TypeScript                    | Typescript, typescript        |
| JavaScript                    | Javascript, javascript        |
| Markdown                      | markdown (in running text)    |
| macOS                         | MacOS, OSX                    |
| CSpell                        | cspell, Cspell                |
| ESLint                        | Eslint, eslint                |
| Prettier                      | prettier                      |
| Vitest                        | vitest                        |
| Changesets (the tool)         | changesets (for the tool)     |
| changeset (one file)          | Changeset (for one file)      |
| Conventional Commits          | conventional commits          |
| kebab-case                    | kebab case, Kebab-Case        |
| HarfBuzz                      | Harfbuzz, harfbuzz            |
| commitlint                    | Commitlint, CommitLint        |
| Pixelmator                    | pixelmator                    |
| DTCG                          | Dtcg, dtcg                    |

A name that is also a command or package keeps its own form in inline code:
`cspell`, `eslint`, `harfbuzzjs`, `sharp`.

### Simbo

Simbo is a name and is capitalized like any other, also in "the brand of Simbo"
or "the symbol of Simbo". Simbo is the name of the owner, not of the brand:
never "Simbo, the brand of Simon Lepel". The lowercase form appears in two
places only. As a handle or technical name, it is always in inline code, such as
`simbo`, `@simbo`, and `simbo-actions`. In the wordmark and the lockup, it is
artwork that shows the handle, and the alt text is "simbo".

Display names are proper names. Those of branded projects read "Simbo’s …" with
the typographic apostrophe, such as Simbo’s Actions; generic and independent
projects write theirs without "Simbo’s" ([system: names](system.md#names)).

## Headings

- Title Case: capitalize every word except articles, coordinating conjunctions,
  and prepositions of up to four letters, unless they come first or last. For
  example "Why One Project per Size".
  - Both parts of a hyphenated compound are capitalized: "Read-Only".
  - "To" before a verb stays lowercase: "How to Release".
  - A particle that belongs to a verb is capitalized: "Set Up", "Roll Out".
  - Code keeps its own case: "Configure `pnpm`".
  - The first word after a colon is capitalized: "Round 4: An `s` with …".

- Title Case applies to headings, document titles, and section names quoted in
  text. Table headers, table cells, list items, link text, and bold lead-ins use
  sentence case. A bold lead-in that names a section keeps the Title Case of the
  section: **How It Works**.

- One H1 per document. H2 for sections, H3 for subsections, H4 only when
  unavoidable.

- No punctuation at the end of a heading.

- No emojis, with one exception (see [emojis](#emojis)).

## Sentences and Paragraphs

- Short sentences, one statement each. Aim for 20 words or fewer; split any
  sentence of more than 30.

- Short paragraphs. A paragraph holds one topic; a new topic starts a new
  paragraph, even when it is a single sentence. A sentence that would fit under
  a different heading starts a new topic.

- Tutorials and guides give the reason for a step that is not obvious, in one
  sentence. Reference sections, such as API, Inputs, and Outputs, state facts
  only.

- Missing information is named as missing in plain words, such as "Not decided
  yet." or "Not measured." Values, versions, and defaults are never invented.

- Error messages say what failed, why, and what to do.

## Lists and Tables

- Lists for three or more parallel items: bulleted for items of equal rank,
  numbered for steps and ranked order.

- Items end with a period when any item of the list is a sentence or has a bold
  lead-in. Lists of fragments only have none. One list keeps one form. An item
  that starts as a fragment stays a fragment, even when a clause follows it
  after a semicolon.

- A bold lead-in ends with a colon inside the bold: `**Label:**`. A fragment
  after it starts in lowercase, a sentence with a capital letter.

- Items that continue the sentence before the list start in lowercase; all other
  items start with a capital letter.

- The status and date at the top of a decision record are a list of two, without
  periods.

- Legal texts, such as licenses and policies, may end items with semicolons.

- A list has a blank line between every two of its items when any item takes
  more than one line in the source formatted by Prettier. The same holds for a
  list of three or more items that each start with a bold term followed by text.
  All other lists have no blank lines. A list never has blank lines between some
  items only.

- Lines of a nested list do not count for the item that holds it; a nested list
  is decided on its own. Text in parentheses after a bold term, such as
  "(optional)", does not count as text.

- Tables for structured data, such as inputs and options. An em dash `—` in a
  table cell means not applicable.

## Numbers, Units, and Dates

- Words for zero to nine in running text. Numerals for 10 and above, and for
  every value with a unit, every version, and every measurement.

- Units stand at the number, without a space: 16px, 5mm, −1%, 23°. This departs
  from the usual American style for units such as mm, so one rule holds for
  every unit. Dimensions with ×: 1280 × 640px. Ratios without spaces: 4.5:1.
  Measurements are not code.

- Sizes on screen are in px, never "pixels"; lengths in print are in mm, never
  in cm with decimals. "Pixels" as a word stays in prose, such as "traced as
  close to the pixels".

- Ranges in text with "to": 400 to 520px.

- Dates as YYYY-MM-DD.

- Hex colors of the brand in uppercase, such as `#CC4444`. Values of others as
  their source writes them, such as GitHub's `#0d1117`.

## Punctuation

- The serial comma: "READMEs, documentation, and descriptions".

- Compound modifiers before a noun take a hyphen: half-circle arches.

- Periods and commas go outside quotation marks unless they belong to the quote,
  so quoted strings stay exact: the alt text is "simbo". This deliberately
  departs from the usual American style.

- Apostrophes and quotation marks are straight (`'`, `"`) in running text. The
  typographic apostrophe appears only in display names, such as Simbo’s Actions.

## Words to Avoid

| Avoid                                   | Why                                        |
| --------------------------------------- | ------------------------------------------ |
| simple, simply, easy, obviously         | Presumes what the reader finds easy        |
| just, in the sense of "merely"          | Belittles the step                         |
| in order to                             | "To" says the same                         |
| ultimate, blazing-fast, lightning-fast  | Claims quality instead of showing it       |
| small or lightweight as a selling point | Claims quality instead of showing it       |
| magic, magically                        | Hides how something works                  |
| please                                  | Instructions are not favors                |
| we, our                                 | There is one author                        |
| e.g., i.e., etc.                        | Write "such as" or "that is"; finish lists |

"Just" in the sense of "exactly" or "only" is fine.

## Code

- Fenced code blocks always name their language. Shell commands use `sh`.

- Commands and examples are complete and minimal: they run as shown and contain
  nothing that is not needed. Command blocks have no prompt such as `$`.

- Templates mark placeholders in uppercase: `<NAME>` for what must be replaced,
  `[NAME]` for what may be left out, as far as the syntax of the template
  allows. The text says what replaces them.

- Inline code in running text for commands, file names, paths, package names,
  identifiers, values of configurations, environment variables, configuration
  keys, and hex colors. Versions, domains such as `simbo.de`, and single letters
  of the wordmark, such as the `s`, are code as well. Version numbers in full,
  such as `11.10.0`, are code; "major version 11" is prose. A version that is
  part of a name, such as WCAG 2.2, CC BY-NC-ND 4.0, or Source Sans 3, stays
  prose.

- Commands use their full form, such as `npm install`, not `npm i`, and
  `git commit --message`, not `git commit -m`, unless the text is about the
  short form. A tool without a long form on every platform keeps its short form,
  such as `rm -rf` on macOS.

- Labels of interfaces in bold, menu paths with `>`: **Settings** > **Pages**.

## Links

- Link text names the target: "[Primer](https://primer.style)", never "click
  here" or "this link".

- No raw URLs in running text, unless the address itself is the information,
  such as a development server at `http://localhost:4173`. Such a URL stands in
  inline code.

- Prefer official documentation as the target.

- Relative links for files in the same repository.

- Decisions are cited by their linked four-digit number:
  [0009](decisions/0009-emojis-where-they-fit.md).

- A file path as link text stays in inline code: [`writing.md`](writing.md).

- Link text that names a section uses sentence case: [print](artwork.md#print),
  [system: branded](system.md#branded).

## Images

Every image has alt text: the text the image shows, or what it shows. Badges
name what they show, such as "CI status". Decorative images get an empty `alt`,
such as the symbol before the title of a README. An image that is the only
content of a link names what the link shows, such as "simbo" for the lockup. A
figure names what it shows and its key values; long explanations belong in the
text, not in the `alt`.

## Callouts

Notes and warnings use GitHub alerts, sparingly and only where the text would
otherwise be missed:

| Alert            | Use                                                      |
| ---------------- | -------------------------------------------------------- |
| `> [!NOTE]`      | Background that helps but is not required                |
| `> [!TIP]`       | A better way to do something                             |
| `> [!IMPORTANT]` | Required to succeed, or to know before using the project |
| `> [!WARNING]`   | Risk of breaking something                               |
| `> [!CAUTION]`   | Risk of losing data or exposing secrets                  |

The marker stands on its own line and ends with two spaces. Without them,
Prettier joins it with the text, and GitHub no longer renders an alert:

```md
> [!IMPORTANT]  
> This project is no longer maintained.
```

No other forms for the same purpose: no bold "Hint:", no emoji warnings, no
custom containers. The one exception is the status line at the top of a guide or
another document, or below the tagline of a README
([conventions](conventions.md#readme)). It is a blockquote whose first line
holds only `**Status:**` and the status. Every further sentence starts on a new
line, and every sentence except the last ends with two spaces:

```md
> **Status:** Accepted.  
> Decided in [0002](decisions/0002-avatar-stays-as-is.md).
```

## Emojis

Emojis are used where they add meaning or recognition, never as decoration. They
appear, for example, in the names of workflows and their steps, or as one emoji
that stands for a project wherever the project appears.

Headings carry no emojis, with one exception: the H1 of an independent project's
README. It may set its project emoji before the title in place of its icon.
Branded projects carry the symbol and no emoji; generic projects carry neither
([system](system.md#brand-architecture)):

```md
# <EMOJI> <TITLE>
```

The [conventions](conventions.md#readme) explain the placeholders.

## Formatting

- Markdown is formatted with Prettier, with prose wrapped at 80 columns.

- Agent rules in `AGENTS.md` keep their lists compact, without blank lines, so
  the file fits one screen.

- Hard line breaks are two trailing spaces, never a backslash. They separate
  lines that belong together, such as the marker of an alert and its text, or
  the sentences of a status line.

- Spelling is checked with CSpell. Code in backticks is skipped, but backticks
  are for code only: real words and names go into a dictionary, never into
  backticks.

- Words that other repositories will likely need go into the shared
  `@simbo/cspell-config`, as abbreviations or as words. The `cspell.yml` of a
  repository lists only words of that repository.
