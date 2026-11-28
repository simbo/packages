# Build of the Bot Avatars

The files of the bots in [`bots/`](../) are built from the exports in
[`exports`](exports/). They are copies of the exports in `03_png-exports`; how
the bots and their exports are made is in the
[sources of the bots](https://github.com/simbo/brand-sources/blob/main/bots/source/README.md)
in the archived repository `simbo/brand-sources`.

The roles of the bots are described in
[system: bots](../../docs/system.md#bots). The file names tell the bots apart:
`simbo-bot` for `simbo[bot]`, `simbo-actions-bot` for `simbo-actions[bot]`.

## Building

Copy the exports from `03_png-exports` in `simbo/brand-sources` to
[`exports`](exports/), then run:

```sh
pnpm run generate:bots
```

[`build.ts`](../../src/bots/build.ts) removes all metadata from the exports,
checks them like the exports of the
[avatar](../../avatar/source/README.md#checks), and builds the files of each bot
from them:

| File                    | From the export        |
| ----------------------- | ---------------------- |
| `<BOT>.png`             | `<BOT>-512.png`        |
| `<BOT>-round.png`       | `<BOT>-round-512.png`  |
| `<BOT>-large.png`       | `<BOT>-1024.png`       |
| `<BOT>-large-round.png` | `<BOT>-round-1024.png` |

`<BOT>` is `simbo-bot` or `simbo-actions-bot`.

`<BOT>-large.png` is the logo of the GitHub App, so the build also stops when it
is larger than 1MiB, the limit for the logo of a GitHub App.
