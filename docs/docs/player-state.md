---
title: Player state
---

# Player state

Every player exposes its state as one `VideoPlayerState` object. Read it reactively with the `useVideoPlayerState` hook inside the player, from anywhere with `ref.current.state`, or get notified of changes with `ref.current.subscribe`. Times and durations are in seconds.

```ts
import { useVideoPlayerState, type VideoPlayerState } from '@infyn8/react/video-player'
```

## A read-only snapshot

- **It's a snapshot.** `state` is the player's state at the moment you read it. The player replaces the object when something in it changes; it never mutates it. So an object you kept from earlier still holds the old values; read `state` again (or use the hook or `subscribe`) to see new ones. While nothing in it changes, you get the same object back, and unchanged nested objects (such as `captions`) keep their identity too.
- **It's read-only.** It's typed `Readonly<VideoPlayerState>`, and writing to it changes nothing. Change the player through its [instance methods](./player-instance.md) (`play()`, `seekTo()`, `mute()`, `selectCaptions()`, …) or its props.
- **Direct changes to `player.video` stay in sync, but skip the player's rules.** The state follows the `<video>` element's own events, so `player.video.currentTime = 30`, `player.video.muted = true` or `player.video.playbackRate = 2` show up in `state` as usual. They don't go through the player, though: no cancelable `before:*` event fires (`before:seek`, `before:play`, `before:ratechange`, …), and seeking policies such as `playable: false` chapters aren't applied. Use the instance methods when those should apply.

## Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `ready` | `boolean` | The current source can play (the `ready` event fired). `false` again while a new source loads. |
| `paused` | `boolean` | Playback is paused. |
| `playing` | `boolean` | Playback is running (also while it waits for data). |
| `ended` | `boolean` | Playback reached the end and hasn't restarted. |
| `buffering` | `boolean` | Waiting for data. |
| `seeking` | `boolean` | A seek or a timeline drag is in progress. |
| `currentTime` | `number` | The playhead position. |
| `duration` | `number` | The media duration; `0` until the metadata is in. |
| `isLive` | `boolean` | The source is a live stream: its duration is infinite (`duration` stays `0`). The timeline is hidden. `false` again while a new source loads. |
| `bufferedEnd` | `number` | The end of the buffered range around the playhead. |
| `volume` | `number` | The volume level, 0–1. It keeps its value while muted. |
| `muted` | `boolean` | The player is muted. |
| `playbackRate` | `number` | The current speed. |
| `playbackRateOptions` | `readonly number[]` | The speeds the speed menu offers. |
| `fullscreen` | `boolean` | This player is in fullscreen. |
| `pip` | `boolean` | This player is in picture-in-picture. |
| `captions` | `VideoPlayerCaptionsState` | `{ enabled, tracks, activeTrack }`; see [Captions](#captions). |
| `chapters` | `readonly TimelineChapter[]` | The chapters, from `timelineData` or a chapters track. |
| `currentChapterIndex` | `number` | Index into `chapters`; `-1` outside any chapter. |
| `qualityLevels` | `readonly QualityLevel[]` | HLS quality levels; empty for non-HLS sources. |
| `quality` | `number \| 'auto'` | The selected level index, or `'auto'` while adaptive bitrate is on. |
| `activeQuality` | `number` | The level index actually playing; differs from `quality` while it is `'auto'`. `-1` until known (always, for native HLS such as iPhone's). |
| `error` | `{ code, message } \| null` | The last error that stopped playback: the `MediaError` code (or `'unknown'`), or for hls.js the error's `details` (such as `'manifestLoadError'`), and a message. Cleared when a new source loads. |
| `controlsVisible` | `boolean` | The controls are shown. |

### Captions

`captions.tracks` lists every subtitles and captions track as `{ id, label, language, kind }`, where `id` is the track's index in `video.textTracks` (the same `id` as in the `captions:change` event). `captions.activeTrack` is the track being shown, or `null` while `captions.enabled` is `false`.

## `useVideoPlayerState`

```ts
useVideoPlayerState<T>( selector: ( state: Readonly<VideoPlayerState> ) => T, isEqual?: ( a: T, b: T ) => boolean ): T
```

Use it in a component rendered inside the player, for example in a `panel`. The component re-renders only when the selected value changes, compared with `isEqual` (`Object.is` by default). Select only what you need:

```tsx
function PlayingBadge () {
  const playing = useVideoPlayerState( ( s ) => s.playing )
  return playing ? <span>Playing</span> : null
}

<VideoPlayer src="/video.mp4" panel={<PlayingBadge />} />
```

A selector that builds a new object or array needs an `isEqual`, or it re-renders on every state change:

```tsx
const sameVolume = ( a: { volume: number, muted: boolean }, b: { volume: number, muted: boolean } ) =>
  a.volume === b.volume && a.muted === b.muted

function VolumeReadout () {
  const { volume, muted } = useVideoPlayerState( ( s ) => ( { volume: s.volume, muted: s.muted } ), sameVolume )
  return <span>{muted ? 'Muted' : `${Math.round( volume * 100 )}%`}</span>
}
```

Selecting a nested object as-is is fine without `isEqual`; it keeps its identity until it changes:

```tsx
const captions = useVideoPlayerState( ( s ) => s.captions )
```

## `ref.current.state`

Outside the player, read the state from the [player instance](./player-instance.md). It is a snapshot and doesn't re-render anything, so read it when you need it: in an event handler, a callback or an effect.

```tsx
import { useRef } from 'react'
import { VideoPlayer, type VideoPlayerInstance } from '@infyn8/react/video-player'

function Lesson () {
  const player = useRef<VideoPlayerInstance>( null )

  const saveProgress = () => {
    const state = player.current?.state
    if ( state ) save( { time: state.currentTime, chapter: state.chapters[state.currentChapterIndex]?.id } )
  }

  return (
    <>
      <VideoPlayer ref={player} src="/lesson.mp4" onPause={saveProgress} />
      <button onClick={saveProgress}>Save progress</button>
    </>
  )
}
```

Event handlers get the instance as `player`, so `e.player.state` works there too. The state is already updated when an event fires:

```tsx
<VideoPlayer src="/video.mp4" onEnded={( e ) => log( 'watched', e.player.state.duration )} />
```

## `ref.current.subscribe`

```ts
subscribe<T>( selector: ( state ) => T, listener: ( value: T, previous: T ) => void, isEqual?: ( a: T, b: T ) => boolean ): () => void
```

To react to state changes outside React (or outside the player tree), subscribe through the instance. It works like the hook without React: `listener` runs only when the selected value changes (compared with `isEqual`, `Object.is` by default), and gets the new and the previous value. It returns the unsubscribe function.

```tsx
useEffect( () => {
  const player = playerRef.current
  if ( !player ) return
  return player.subscribe( ( s ) => s.captions.activeTrack?.language ?? null, ( language ) => savePreference( language ) )
}, [] )
```

For one-off moments rather than state (a seek finished, a shortcut was pressed, a chapter was entered), listen for the matching [event](./events.md) instead.
