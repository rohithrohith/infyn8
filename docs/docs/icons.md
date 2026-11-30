---
title: Icons
---

# Icons

Every icon in the player can be replaced. Pass the icons you want to change, by name, through
the `icons` option. The ones you leave out keep the built-in [Lucide](https://lucide.dev) icon.

```tsx
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer, type VideoPlayerIcons } from '@infyn8/react/video-player'

const brandIcons: Partial<VideoPlayerIcons> = {
	play: <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>,
	pause: <svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" /></svg>,
}

// Every player
configurePlayer( { icons: brandIcons } )

// One player; overrides configurePlayer() icon by icon, so this one keeps the brand play/pause icons.
<VideoPlayer src="/video.mp4" icons={{ settings: <img src="/gear.svg" alt="" /> }} />
```

`icons` takes a partial `VideoPlayerIcons`: one `ReactNode` per icon name. The prop merges over
`configurePlayer()` icon by icon, like the other [object settings](./configuration.md), and
changes apply live. Setting an icon to `undefined` gives you the one below it back
(`configurePlayer()`'s, or the built-in one).

## What the player does with your icon

Each custom icon is rendered inside a wrapper:

```html
<span class="infyn8__icon" data-infyn8-custom-icon="play" aria-hidden="true">
	<!-- your icon -->
</span>
```

- **`aria-hidden="true"`**: the icon is never read out. The button around it already has an
  accessible name ("Play", "Settings", ...), so don't give your icon its own label. Use `alt=""`
  on an `<img>`.
- **The icon class**: the wrapper gets the same class as the built-in icons, so
  [`classes.icon`](./theming.mdx#class-names) and the `iconSize` [theme token](./theming.mdx)
  (`--infyn8-icon-size`) size it. A direct `<svg>` or `<img>` child fills the wrapper. Use
  `currentColor` in your SVG to pick up the control's text color.
- **`data-infyn8-custom-icon`**: the icon's name, for your own CSS.

`null` renders an empty wrapper, which hides the icon. The button stays, so keep that for
buttons that also show text.

:::tip Define icons once

JSX elements are compared by identity, so an inline `icons={{ play: <MyPlay /> }}` is a new
value on every render, and the player rebuilds its icons each time. Define the object outside the
component, or wrap it in `useMemo`.

:::

The built-in icons ship with the package whether you replace them or not; overriding them
doesn't make the bundle smaller.

## Icon names

| Name | Where it shows |
| --- | --- |
| `play` / `pause` | Play button, and the centered play button on touch devices |
| `muted` | Mute button while muted or at volume 0 |
| `mediumVolume` | Mute button below 75% volume |
| `highVolume` | Mute button at 75% volume and above |
| `seekForward` / `seekBackward` | Seek buttons, and the flash after a double-tap seek |
| `playbackSpeed` | Playback speed button, and its row in the Settings menu |
| `enterFullscreen` / `exitFullscreen` | Fullscreen button |
| `captions` / `captionsOff` | Captions button while captions are on / off, and the captions row in Settings (`captions`) |
| `pip` | Picture-in-picture button |
| `cast` | Cast button (only when [casting](./casting.md) is on) |
| `quality` | Quality button, and its row in the Settings menu |
| `settings` | Settings button, and the caption style button in the captions menu |
| `arrowBack` | Back button in a menu's header |
| `chevronRight` | Rows in the caption style menu that open a sub-menu |
| `checkIcon` | The selected option in a menu |
| `close` | Close buttons of the chapters panel and the keyboard shortcuts dialog |

`VideoPlayerIconName` is the union of these names.
