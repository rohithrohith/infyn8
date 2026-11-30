---
title: Component overrides
---

# Component overrides

Some pieces of the player can be swapped for your own React components: the buffering spinner,
the error screen, the tooltips, and so on. Pass the ones you want to change, by name, through the
`components` option. The ones you leave out keep the built-in component.

```tsx
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer, type ErrorOverlayProps } from '@infyn8/react/video-player'

function BrandSpinner () {
	return <div className="brand-spinner" aria-hidden="true" />
}

function BrandError ( { error, retry }: ErrorOverlayProps ) {
	return (
		<div className="brand-error" role="alert">
			<p>Something went wrong ({error.code}).</p>
			<button onClick={retry}>Try again</button>
		</div>
	)
}

// Every player
configurePlayer( { components: { Spinner: BrandSpinner } } )

// One player; overrides configurePlayer() component by component, so this one keeps BrandSpinner.
<VideoPlayer src="/video.mp4" components={{ ErrorOverlay: BrandError }} />
```

`components` takes a partial `VideoPlayerComponents`: one React component per name. The prop
merges over `configurePlayer()` component by component, like the other
[object settings](./configuration.md), and changes apply live. Setting a component to `undefined`
gives you the one below it back (`configurePlayer()`'s, or the built-in one).

The player decides **when** each component shows; your component decides **what** it looks like.
It gets only the props listed below. Everything else (the player's state, its actions) stays
inside the player; read more with [`useVideoPlayerState`](./player-state.md) or
[`useVideoPlayerInstance`](./player-instance.md), which work inside your component because it
renders inside the player.

:::tip Define components once

Define your components at module level, not inside another component. A component defined
inline (`components={{ Spinner: () => <MySpinner /> }}`) is a new component on every render, so
React unmounts and remounts it each time.

:::

## Wrapping the built-in components

The built-in components are exported as `DEFAULT_COMPONENTS`. Render one inside your own to add
to it instead of starting over:

```tsx
import { DEFAULT_COMPONENTS, type ErrorOverlayProps } from '@infyn8/react/video-player'

function ErrorWithReport ( props: ErrorOverlayProps ) {
	return (
		<>
			<DEFAULT_COMPONENTS.ErrorOverlay {...props} />
			<a className="report-link" href={`/report?code=${props.error.code}`}>Report this problem</a>
		</>
	)
}
```

The built-in components read the player's [classes](./theming.mdx#class-names),
[icons](./icons.md) and [strings](./translations.md), so they keep following those options
when you wrap them.

## Components

### `Spinner`

Shown in the middle of the video while the player waits for data. Takes no props
(`SpinnerProps` is empty). Hidden while `layout.interactionArea.bufferLoader.enabled` is `false`
(see [Layout](./layout.md)).

Built-in: a CSS ring with the `interactionArea.bufferLoader` class.

### `ErrorOverlay`

Shown over the video and its controls after a media error, until a new source starts loading.

| Prop | Type | Description |
| --- | --- | --- |
| `error` | `VideoPlayerError` | `{ code, message }`: the `MediaError` code (or `'unknown'`) and the browser's message. Same as `state.error`. |
| `retry` | `() => void` | Reloads the source and, once its metadata is in, seeks back to where playback stopped. The overlay hides as soon as the reload starts. |

Built-in: the `playbackError` string and a Retry button (`retry` string), with the
`errorOverlay.*` classes. It has `role="alert"`, so screen readers announce the error. Give your
own overlay `role="alert"` too.

### `StartOverlay`

Shown over the video until the current source first plays, and again after the source changes.
It isn't shown while the `ErrorOverlay` is.

| Prop | Type | Description |
| --- | --- | --- |
| `poster` | `string \| undefined` | The player's `poster` prop. |
| `play` | `() => void` | Starts playback, like the play button. |

Built-in: renders nothing, so the `<video>`'s native poster shows. Replace it to add a custom
poster or a large start button:

```tsx
function StartScreen ( { poster, play }: StartOverlayProps ) {
	return (
		<button className="start-screen" onClick={play} style={{ backgroundImage: `url(${poster})` }}>
			Watch the video
		</button>
	)
}
```

Your overlay covers the controls, so give it a size and position (e.g. `position: absolute;
inset: 0`) and make starting playback its main action.

### `CenterPlayButton`

The play / pause button centered over the video on touch devices. On desktop, a click anywhere on
the video plays and pauses instead, so this button isn't shown there. Hidden while buffering
(the `Spinner` takes its place) and while `layout.interactionArea.playPause.enabled` is `false`.

| Prop | Type | Description |
| --- | --- | --- |
| `playing` | `boolean` | Playback is running. |
| `togglePlay` | `() => void` | Plays or pauses. |

Clicks on it don't reach the video behind it, so they don't also count as a tap on the video.

Built-in: the `play` / `pause` icon in a button with the `buttons.centeredPlayPauseBtn` class,
labelled with the `play` / `pause` strings.

### `SeekFlash`

Shown briefly on one side of the video after a double-tap or keyboard seek. Hidden while
`layout.interactionArea.seekFlash.enabled` is `false`.

| Prop | Type | Description |
| --- | --- | --- |
| `side` | `'left' \| 'right'` | `'left'` after seeking backward, `'right'` after seeking forward. |
| `amount` | `number` | Seconds seeked, always positive. |

Built-in: the `seekBackward` / `seekForward` icon and the `seekFlashBackward` /
`seekFlashForward` string, with the `seekFlash.*` classes. It's `aria-hidden`: the time slider
already announces the new position.

### `ShortcutsOverlay`

The [keyboard shortcuts](./keyboard-shortcuts.md) dialog, opened with `?` (the `showShortcuts`
action). Rendered only while it's open.

| Prop | Type | Description |
| --- | --- | --- |
| `groups` | `ShortcutsOverlayGroup[]` | Every bound shortcut, grouped: `{ title, items: [{ action, description, keys }] }`. Titles, descriptions and key names are already in the player's strings. |
| `close` | `() => void` | Closes the dialog. |

The player handles part of the dialog behaviour for you: Escape closes it, and focus goes back to
where it was when it closes. Your component handles the rest: move focus into the dialog when it
mounts, and keep Tab inside it. Use `role="dialog"`, `aria-modal="true"` and a label.

Built-in: a modal dialog with the `shortcutsOverlay.*` classes and a close button.

### `Tooltip`

The tooltip of each control button. Buttons without a label (e.g. the time display) get no
tooltip, and this component isn't rendered for them.

| Prop | Type | Description |
| --- | --- | --- |
| `label` | `ReactNode` | What the button does, e.g. "Play" or "Settings". |
| `shortcut` | `string \| null` | The button's keyboard shortcut, formatted for the user's platform (e.g. `'Space'` or `'⌘K'`), or `null` when the button has none. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | Where the built-in tooltip opens: below the buttons in the top row, above them elsewhere. |
| `children` | `ReactElement` | The button. Render it unchanged: it carries its own handlers and accessible name. |

```tsx
import { VideoPlayer, type TooltipProps } from '@infyn8/react/video-player'

function TitleTooltip ( { label, shortcut, children }: TooltipProps ) {
	const text = shortcut ? `${label} (${shortcut})` : String( label )
	return <span title={text}>{children}</span>
}

const components = { Tooltip: TitleTooltip }

<VideoPlayer src="/video.mp4" components={components} />
```

Built-in: shown on hover, on keyboard focus, and on long-press on touch devices, after a short
delay. It renders in `document.body`, with the `tooltip.*` classes.

## Types

Every props type is exported from `@infyn8/react/video-player`: `SpinnerProps`,
`ErrorOverlayProps`, `StartOverlayProps`, `CenterPlayButtonProps`, `SeekFlashProps`,
`ShortcutsOverlayProps`, `TooltipProps` and `TooltipPlacement`, plus `VideoPlayerComponents`,
`ShortcutsOverlayGroup` and `ShortcutsOverlayItem`.
