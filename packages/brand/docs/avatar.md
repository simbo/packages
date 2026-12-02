# Avatar

> **Status:** Accepted.  
> Decided in [0002](decisions/0002-avatar-stays-as-is.md) and
> [0023](decisions/0023-avatar-artwork-and-bots.md).  
> How the files are made is in the
> [sources](https://github.com/simbo/brand-sources/blob/main/avatar/source/README.md),
> how they are built in the [build](../avatar/source/README.md).

![Ink drawing of Simon Lepel's head on a C44 ground](../avatar/simbo-avatar-round.png)

The avatar is a comic-like ink drawing of Simon Lepel's head in grayscale, cut
out in front of a solid C44 (`#CC4444`) ground.

It is the personal face of the brand: it stands where a person is shown. The
[artwork](artwork.md) complements it where the avatar would be too small or
where a portrait does not fit.

## Files

| File                                                                     | Size   | Use                                                 |
| ------------------------------------------------------------------------ | ------ | --------------------------------------------------- |
| [`simbo-avatar.png`](../avatar/simbo-avatar.png)                         | 512px  | Standard: profiles on every platform, square        |
| [`simbo-avatar-round.png`](../avatar/simbo-avatar-round.png)             | 512px  | Standard, where a round crop is shown               |
| [`simbo-avatar-large.png`](../avatar/simbo-avatar-large.png)             | 2048px | Speaker profiles, press, print, large displays      |
| [`simbo-avatar-large-round.png`](../avatar/simbo-avatar-large-round.png) | 2048px | The same, round                                     |
| [`icons/favicon.ico`](../avatar/icons/favicon.ico)                       | 32px   | Optional favicon of pages about Simon Lepel himself |
| [`icons/favicon.png`](../avatar/icons/favicon.png)                       | 64px   | Optional favicon of pages about Simon Lepel himself |
| [`icons/apple-touch-icon.png`](../avatar/icons/apple-touch-icon.png)     | 180px  | Optional favicon of pages about Simon Lepel himself |

The 512px file is made for avatar sizes: its lines are stronger and calmer than
in a larger render scaled down. Most platforms show avatars at about 512px or
smaller. At 300dpi, the 512px file prints only about 43mm wide.

The 2048px file shows more detail and is meant to be seen large.

## Favicon

Pages with a direct relation to Simon Lepel as a person may use the icons of the
avatar as their favicon. Examples are the start page of the personal website or
its "about" page. Every other page uses the
[icons of the symbol](artwork.md#icons).

Such a page links the icons of the avatar like this:

```html
<link rel="icon" href="/favicon.png" type="image/png" />
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

## Web Versions

For websites, [`avatar/web/`](../avatar/web/README.md) has every crop at 128,
256, 512, and 1024px as AVIF, WebP, and PNG, each made from its own export. Its
README shows how to use them with `<picture>`, for a fixed and a responsive
size.

## Square or Round

Upload the square file where a platform crops round by itself. Use the round
file where the crop is up to the layout, such as documents, slides, and
websites. A layout may also crop the square file round, such as with
`border-radius`; the round file keeps the smoothed edge of the circle. The same
holds for the bot avatars.

## Minimum Size

The drawing stays legible down to 64px. Below that, use the
[symbol](artwork.md#symbol). Favicons and account pictures are the exceptions:
the avatar may be shown as small as a browser renders its favicon or a platform
scales its account picture. The same holds for the avatars of the bots.

## Misuse

- Never recolor the avatar, change the C44 ground, or add filters.
- Never crop it differently, stretch it, or rotate it.
- Never add a frame, a shadow, or a second ring around the round crop.
- Never place text or other graphics on it.

Using the avatar to refer to Simon Lepel is allowed as the
[brand usage policy](../BRAND-USAGE.md) describes. The roles of avatar and
artwork are in the [system](system.md#avatar-and-artwork).
