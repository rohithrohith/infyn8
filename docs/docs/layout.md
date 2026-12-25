---
title: Layout
---

# Layout

The `layout` option decides which controls the player shows, where, and in what order. You can
turn whole regions off, reorder or remove the built-in controls, add your own elements next to
them, and give narrow players a different arrangement. To replace the controls entirely, see
[Build your own controls](./custom-controls.mdx).

```tsx
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer } from '@infyn8/react/video-player'

// Every player: no chapter title.
configurePlayer( { layout: { controlsBar: { left: ['play', 'volume', 'time'] } } } )

// One player: fullscreen first on the right.
<VideoPlayer src="/video.mp4" layout={{ controlsBar: { right: ['fullscreen', 'settings'] } }} />
```

## Regions

```text
┌──────────────────────────────────────────────────────────────┐
│                                                [ topRight ]  │
│                                                              │
│                       interactionArea                        │
│                                                              │
│  [ controlsBarTop.left ]           [ controlsBarTop.right ]  │
│  [━━━━━━━━━━━━━━━━━━━━━━━ timeline ━━━━━━━━━━━━━━━━━━━━━━━]  │
│  [ controlsBar.left ]                 [ controlsBar.right ]  │
└──────────────────────────────────────────────────────────────┘
```

| Region | Groups | Default |
| --- | --- | --- |
| `controlsBarTop` | `left`, `right` | Empty, so it doesn't render. |
| `controlsBar` | `left`, `right` | Play, seek, volume, time, chapter title · captions, picture-in-picture, playback speed, cast, settings, fullscreen. |
| `topRight` | `controls` | Empty on wide players. Narrow players move some controls here (see [Narrow players](#narrow-players)). |
| `timeline` | – | The seek bar. Hidden for live streams (`state.isLive`), since they have no duration to seek along. |
| `interactionArea` | – | The area over the video that takes clicks, taps and double-taps. |

Every region takes `enabled`. `enabled: false` hides it and everything in it:

```tsx
// Timeline and bar only: clicking the video does nothing.
<VideoPlayer src="/video.mp4" layout={{ interactionArea: { enabled: false } }} />
```

`interactionArea` also takes `enabled` for its parts: `playPause` (the centered button on touch
devices), `bufferLoader`, `seekFlash` and `captions`.

```tsx
<VideoPlayer src="/video.mp4" layout={{ interactionArea: { bufferLoader: { enabled: false } } }} />
```

A bar or row with nothing to show doesn't render, so an empty `controlsBarTop` takes no space.

## Groups

A group is a list, rendered left to right. Each entry is one of:

- **A `ControlId`**, the name of a built-in control (see the list below).
- **A React element**, your own control. Give it a `key`.
- **An array of these**, which share one rounded "pill" background, like the built-in right group.

A built-in control on its own gets a pill of its own. Your elements render as you give them; put
them in an array with built-in controls to share their pill.

```tsx
layout={{
	controlsBar: {
		// Each in its own pill; the two seek buttons share one.
		left: ['play', ['seekBackward', 'seekForward'], 'volume', 'time', 'chapters'],
		// One pill for all of them.
		right: [['captions', 'pip', 'playbackRate', 'cast', 'settings', 'fullscreen']],
	},
}}
```

A group you set replaces the built-in one; `[]` empties it. Controls you leave out aren't
rendered, but their keyboard shortcuts still work (see
[Keyboard shortcuts](./keyboard-shortcuts.md) to turn those off).

### Controls

| `ControlId` | Control | Renders when |
| --- | --- | --- |
| `play` | Play/pause | Always |
| `seekBackward` | Seek back by `seekStep` | On touch devices. Desktop uses the keyboard and the seek bar. |
| `seekForward` | Seek forward by `seekStep` | On touch devices |
| `volume` | Mute button and volume slider | Always |
| `time` | Current time and duration | Always |
| `chapters` | Current chapter title; opens the chapters list | A chapter is playing |
| `captions` | Captions on/off | The video has captions |
| `playbackRate` | Playback speed menu | Always |
| `quality` | Quality menu | The stream has quality levels (HLS) |
| `pip` | Picture-in-picture | The browser supports it |
| `cast` | Cast | `cast` is on (see [Casting](./casting.md)) |
| `settings` | Settings menu (speed, captions, quality) | Always |
| `fullscreen` | Fullscreen | Always |

The list is exported as `CONTROL_IDS`, and the built-in layout as `DEFAULT_LAYOUT`.

A control that doesn't apply renders nothing, and a pill whose controls all render nothing is left
out, so you can list `cast` or `captions` without checking first.

## Narrow players

Below `narrow.breakpoint` (600px of controls width by default), the player uses the groups in
`narrow`. A group missing from `narrow` uses its normal value. The built-in narrow layout:

| Group | Narrow default |
| --- | --- |
| `controlsBar.left` | `['play', 'volume', 'time', 'chapters']`: no seek buttons (double-tap seeks instead). |
| `controlsBar.right` | `[['captions', 'settings', 'fullscreen']]` |
| `topRight.controls` | `[['pip', 'playbackRate', 'cast']]` |

Controls in the top-right row open their menus and tooltips downward. The player root gets
`data-narrow` and the bar gets `controlBar.narrow` while narrow (see [Theming](./theming.mdx)).

```tsx
layout={{
	controlsBar: { right: ['captions', 'settings', 'fullscreen'] },
	narrow: {
		breakpoint: 480,
		controlsBar: { right: ['settings', 'fullscreen'] },
	},
}}
```

The narrow groups belong to the layout they were written for. When you set a group without a
`narrow` value for it, the built-in narrow value is dropped and your group applies at every width.
`controlsBar.right` and `topRight.controls` count as one group here, since the narrow layout moves
controls from one to the other: set either and neither keeps its built-in narrow value. So
`controlsBar: { right: ['fullscreen'] }` shows just the fullscreen button at every width, and
nothing moves to the top-right row.

## Layering

`layout` resolves as `DEFAULT_LAYOUT` ← `configurePlayer({ layout })` ← the `layout` prop, like
the other [settings](./configuration.md). `enabled` flags and `narrow.breakpoint` merge key by key;
a group replaces the one below it. Repeated `configurePlayer()` calls layer the same way.

```tsx
configurePlayer( { layout: { controlsBar: { right: ['settings', 'fullscreen'] } } } )

// Keeps configurePlayer()'s right group and only hides the timeline.
<VideoPlayer src="/video.mp4" layout={{ timeline: { enabled: false } }} />
```

:::tip Define the layout once

Elements are compared by identity, so an inline `layout={{ controlsBar: { right: [<Share key="share" />] } }}`
is a new value on every render, and the player re-renders its controls each time. Define the
layout outside the component, or wrap it in `useMemo`.

:::

## Examples

### Minimal player

Play, time and fullscreen, at every width:

```tsx
import { VideoPlayer, type VideoPlayerLayout } from '@infyn8/react/video-player'

const minimal: VideoPlayerLayout = {
	controlsBar: { left: ['play', 'time'], right: ['fullscreen'] },
}

<VideoPlayer src="/video.mp4" layout={minimal} />
```

### Custom button

Your element goes in a group like a built-in control. Here it shares the right pill:

```tsx
import { VideoPlayer, type VideoPlayerLayout } from '@infyn8/react/video-player'

function ShareButton () {
	return (
		<button type="button" onClick={() => navigator.share?.( { url: location.href } )}>
			Share
		</button>
	)
}

const withShare: VideoPlayerLayout = {
	controlsBar: { right: [['captions', 'settings', <ShareButton key="share" />, 'fullscreen']] },
	narrow: { controlsBar: { right: [['settings', <ShareButton key="share" />, 'fullscreen']] } },
}

<VideoPlayer src="/video.mp4" layout={withShare} />
```

Inside the player, your control can read the player with
[`useVideoPlayerState`](./player-state.md) and [`useVideoPlayerInstance`](./player-instance.md).

### Reordered bar

Volume first, the chapter title on the right, and settings before captions:

```tsx
const reordered: VideoPlayerLayout = {
	controlsBar: {
		left: ['volume', 'play', 'time'],
		right: ['chapters', ['settings', 'captions', 'pip', 'fullscreen']],
	},
}
```

## Warnings

The player logs a warning through the [logger](./logging.md) (scope `video-player:layout`), once
per problem, when a group contains:

- **an unknown control**, e.g. a misspelt `'fulscreen'`. It is skipped.
- **an element without a `key`**. It still renders, keyed by its position, so moving it remounts it.
