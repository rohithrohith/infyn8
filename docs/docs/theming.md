---
title: Theming
---

# Theming

:::info Coming soon

This page will document how to restyle the player.

:::

## Caption variables are per player

Caption styles are CSS custom properties. When a viewer changes caption settings in a
player's menu, the player writes the new values as inline custom properties on **its own root
element** (`.infyn8`), never on `:root`. Two players on the same page therefore keep separate
caption styles.

| Variable | Caption setting |
| --- | --- |
| `--infyn8-caption-font-family` | Font family |
| `--infyn8-caption-size` | Font size |
| `--infyn8-caption-padding` | Padding |
| `--infyn8-caption-color` | Text color |
| `--infyn8-caption-bg` | Background color |
| `--infyn8-caption-bg-opacity` | Background opacity |
| `--infyn8-caption-opacity` | Text opacity |

The stylesheet declares defaults for these on `:root`. To change the defaults for every
player, override them on `:root`; to change one player, set them on that player's root
(for example through `classes.root`). A value the viewer picks in the menu always wins,
because it is set inline on the player root.

## State attributes

The player root (`.infyn8`) carries a data attribute for each piece of media state. An
attribute is **present while its state is true and absent otherwise**, so select on presence
(`[data-paused]`), not on a value. Each player sets its own attributes, so two players on one
page style independently. These attributes are part of the public styling API.

| Attribute | Present when |
| --- | --- |
| `data-paused` | Playback is paused, including before the first play. |
| `data-playing` | Playback has started and is not paused. |
| `data-buffering` | The player is waiting for data: from load until it can play, and from a `waiting` event until playback resumes. |
| `data-ended` | Playback reached the end. Removed when playback restarts or the viewer seeks back. |
| `data-seeking` | The viewer is scrubbing the timeline or dragging a timeline event. Not set for keyboard or programmatic seeks. |
| `data-fullscreen` | This player is in fullscreen. |
| `data-pip` | The video is in picture-in-picture. |
| `data-captions` | Captions are turned on. |
| `data-controls-visible` | The controls are shown. See [Controls auto-hide](#controls-auto-hide). |
| `data-popper-open` | A menu (settings, playback speed, chapters) is open. The built-in styles keep the controls shown while it is. |
| `data-error` | The media failed to load or play. Removed when a new source starts loading. |
| `data-touch` | The device is touch-primary (`(hover: none) and (pointer: coarse)`). |
| `data-narrow` | The controls are narrower than the `narrowBreakpoint` prop. |

Two elements inside the player carry their own state attribute:

| Element | Attribute | Present when |
| --- | --- | --- |
| `.infyn8__timeline-event-marker` | `data-highlighted` | Its event chip was just clicked (for 2 seconds). |
| `.infyn8__captions-container` | `data-grabbing` | The viewer is dragging the caption box. |

```css
/* Dim the video while paused, but not once it has ended. */
.infyn8[data-paused]:not([data-ended]) video {
  filter: brightness(0.7);
}

/* A thicker timeline while the viewer scrubs. */
.infyn8[data-seeking] .infyn8__timeline {
  height: 8px;
}

/* Outline a player whose media failed. */
.infyn8[data-error] {
  outline: 2px solid crimson;
}

/* Hide the cursor along with the controls. */
.infyn8[data-playing]:not([data-controls-visible]) {
  cursor: none;
}
```

### Controls auto-hide

Moving the pointer over the player, or tapping the video on a touch device, shows the
controls and sets `data-controls-visible`. After `controlsHideDelay` milliseconds without
activity they hide again (default `5000`). They stay shown while playback is paused, while
the viewer is seeking, and while a menu is open; on touch, another tap hides them right away.

```tsx
// Every player
configurePlayer( { controlsHideDelay: 3000 } )

// One player; overrides configurePlayer(). 0 never hides the controls.
<VideoPlayer src="video.mp4" controlsHideDelay={0} />
```
