---
title: Player instance (ref)
---

# Player instance (ref)

A `ref` on `<VideoPlayer>` gives you its `VideoPlayerInstance`: the imperative API for one player. The same object is `e.player` on every event the player fires, and `useVideoPlayerInstance()` returns it inside the player tree.

```tsx
import { useRef } from 'react'
import { VideoPlayer, type VideoPlayerInstance } from '@infyn8/react/video-player'

function Lesson () {
  const player = useRef<VideoPlayerInstance>( null )

  return (
    <>
      <VideoPlayer ref={player} src="/lesson.mp4" />
      <button onClick={() => player.current?.seekTo( 90 )}>Jump to the demo</button>
      <button onClick={() => player.current?.nextChapter()}>Next chapter</button>
    </>
  )
}
```

The methods go through the player, so its rules apply: cancelable `before:*` events fire and can stop the change, and seeks are clamped to the duration and redirected away from `playable: false` chapters. Seeks started from the instance have `source: 'api'`. Changing `player.video` directly skips all of that; see [Player state](./player-state.md#a-read-only-snapshot).

## Playback

| Member | Description |
| --- | --- |
| `play(): Promise<void>` | Starts playback. Fires `before:play`. |
| `pause(): Promise<void>` | Pauses playback. Fires `before:pause`. |
| `togglePlay(): Promise<void>` | Plays when paused, pauses otherwise. |
| `seekTo( time: number ): void` | Seeks to `time` seconds, clamped to the duration (the seekable window while it's unknown, as for a live stream) and to playable chapters. Fires `before:seek`. |
| `nextChapter(): void` | Seeks to the start of the next playable chapter. Does nothing after the last one. Fires `before:seek`. |
| `prevChapter(): void` | Seeks to the start of the current chapter; within its first 3 seconds, to the start of the previous playable one. Fires `before:seek`. |
| `setPlaybackRate( rate: number ): void` | Sets the speed. Fires `before:ratechange`. |

## Volume

| Member | Description |
| --- | --- |
| `setVolume( volume: number ): void` | Sets the volume (0–1). `0` also mutes; any other value unmutes. |
| `mute(): void` | Mutes. The volume level is kept, so `state.volume` doesn't change. Does nothing when already muted. |
| `unmute(): void` | Unmutes. At volume 0 it brings back the last audible volume (0.5 if there was none). Does nothing when not muted. |

## Display

| Member | Description |
| --- | --- |
| `toggleFullscreen(): Promise<void>` | Enters or exits fullscreen. Fires `before:fullscreen`. On iPhone, which has no element Fullscreen API, the player fills the page instead. |
| `togglePiP(): Promise<void>` | Enters or exits picture-in-picture. Fires `before:pip`. |

## Captions and quality

| Member | Description |
| --- | --- |
| `selectCaptions( id: number \| null ): void` | Shows the captions track with this `id` from `state.captions.tracks`, or turns captions off for `null`. An `id` that isn't a subtitles or captions track is ignored. Fires `captions:change` when something changes. |
| `setQuality( level: number \| 'auto' ): void` | Locks HLS playback to the level at this index in `state.qualityLevels`, or turns adaptive bitrate back on for `'auto'`. Does nothing for non-HLS sources and for native HLS. Fires `quality:change`. |

## State

| Member | Description |
| --- | --- |
| `state: Readonly<VideoPlayerState>` | A read-only snapshot of the player's public state. See [Player state](./player-state.md) for the fields. |
| `subscribe( selector, listener, isEqual? ): () => void` | Calls `listener( value, previous )` whenever `selector( state )` changes, compared with `isEqual` (`Object.is` by default). Returns the unsubscribe function. See [Player state](./player-state.md#refcurrentsubscribe). |

```ts
const unsubscribe = player.subscribe( ( s ) => s.ended, ( ended ) => {
  if ( ended ) showNextVideo()
} )
```

## Events

| Member | Description |
| --- | --- |
| `on( type, handler, options? ): () => void` | Adds a listener for a player event, `'*'` for every event, or a custom event name. Returns a function that removes it. `options.signal` (an `AbortSignal`) removes it when aborted. |
| `once( type, handler, options? ): () => void` | Like `on`, but the listener is removed after its first call. |
| `off( type, handler? ): void` | Removes `handler` for `type`, or every listener for `type` when `handler` is left out. |
| `fire( type, detail?, nativeEvent? ): event` | Fires an event, usually a custom one, to every listener and the matching handler prop. Returns the event, so `fire( … ).defaultPrevented` tells you whether a listener canceled it. |

To type a helper around these, import from `@infyn8/react/video-player`: `VideoPlayerEventHandler<K>` for a declared event's listener, `VideoPlayerWildcardHandler` (it receives a `VideoPlayerAnyEvent`) for `'*'`, `VideoPlayerCustomEvent` for a custom event, `ListenerOptions` for `options`, and `Dispose` for the returned function.

See [Events](./events.md) for every event and its `detail`.

## Elements

| Member | Description |
| --- | --- |
| `video: HTMLVideoElement \| null` | The player's `<video>` element; `null` before it mounts. |
| `container: HTMLElement \| null` | The player's root element; `null` before it mounts. |
