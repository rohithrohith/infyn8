# infyn8
I simple open-source react npm package which provide highly customizable Video Player, Audio Player and Image renderers.

## Install
```sh
npm i @infyn8/react
```

## Stack
- React
- Zustand/React Context: Isolated State management.

## Video Player
Customizable and Ejectable video player for react with features like Chapters, Timeline events, Captions, Trascripts and more features that are required for every modern player.

## Events
Every player event is a `VideoPlayerEvent<K>`:

```ts
interface VideoPlayerEvent<K> {
	type: K
	detail: VideoPlayerEventMap[K]   // the payload, see the table below
	player: VideoPlayerInstance      // the player that fired it
	nativeEvent?: Event              // the DOM or media event behind it, when there is one
	timeStamp: number                // same clock as Event.timeStamp
	defaultPrevented: boolean
	preventDefault (): void          // only does something for before:* events
}
```

Times and durations are in seconds.

### Event reference

**Media** - fired from the matching `<video>` event, after the player has updated its own state.

| Event | Prop | `detail` |
|---|---|---|
| `loadedmetadata` | `onLoadedMetadata` | `{ duration }` |
| `canplay` | `onCanPlay` | - |
| `play` | `onPlay` | - |
| `playing` | `onPlaying` | - |
| `pause` | `onPause` | - |
| `waiting` | `onWaiting` | - |
| `ended` | `onEnded` | - |
| `seeking` | `onSeeking` | `{ time }` |
| `seeked` | `onSeeked` | `{ time }` |
| `timeupdate` | `onTimeUpdate` | `{ time, duration }` |
| `durationchange` | `onDurationChange` | `{ duration }` |
| `progress` | `onProgress` | `{ bufferedEnd }` |
| `volumechange` | `onVolumeChange` | `{ volume, muted }` |
| `ratechange` | `onRateChange` | `{ rate }` |
| `error` | `onError` | `{ code, message, fatal, source: 'media' \| 'hls' }` |

**Player**

| Event | Prop | `detail` | Fires when |
|---|---|---|---|
| `ready` | `onReady` | - | the first `canplay` after metadata, once per source |
| `chapter:change` | `onChapterChange` | `{ index, previousIndex, chapter }` | playback enters another chapter; `index` is `-1` outside every chapter |
| `cue:change` | `onCueChange` | `{ index, cue }` | the active transcript cue changes; `-1` / `null` between cues |
| `captions:change` | `onCaptionsChange` | `{ enabled, track }` | captions are turned on or off, or the track changes |
| `quality:levels` | `onQualityLevels` | `{ levels }` | an HLS manifest lists its quality levels |
| `quality:change` | `onQualityChange` | `{ level }` | the quality level changes; `level` is an index or `'auto'` |
| `fullscreen:change` | `onFullscreenChange` | `{ active }` | the player enters or leaves fullscreen |
| `pip:change` | `onPipChange` | `{ active }` | the player enters or leaves Picture-in-Picture |
| `timeline:event` | `onTimelineEvent` | `{ event }` | playback reaches a timeline event |
| `timeline:events-change` | `onTimelineEventsChange` | `{ events }` | timeline events are added, moved or deleted |

**Cancelable** - fired before the action; call `e.preventDefault()` to stop it.

| Event | Prop | `detail` |
|---|---|---|
| `before:play` | `onBeforePlay` | - |
| `before:pause` | `onBeforePause` | - |
| `before:seek` | `onBeforeSeek` | `{ from, to, requestedTo, source }` |
| `before:ratechange` | `onBeforeRateChange` | `{ from, to }` |
| `before:fullscreen` | `onBeforeFullscreen` | `{ enter }` |
| `before:pip` | `onBeforePip` | `{ enter }` |

In `before:seek`, `to` is where the seek will land after the player's own rules (such as skipping `playable: false` chapters), and `requestedTo` is where it was asked to go. `source` is `'timeline'`, `'keyboard'`, `'button'` or `'api'`.

### Three ways to listen
All three go through the same emitter, so they see the same events.

**Props** - one optional prop per event. Inline handlers are fine: changing a handler never re-subscribes.
```tsx
<VideoPlayer
	src="/video.m3u8"
	onPlay={() => console.log( 'playing' )}
	onChapterChange={( e ) => console.log( 'chapter', e.detail.chapter?.title )}
/>
```

**Hook** - inside any component rendered within the player, such as one passed as `panel` or `children`:
```tsx
import { useVideoPlayerEvent } from '@infyn8/react/video-player'

function WatchProgress () {
	useVideoPlayerEvent( 'timeupdate', ( e ) => saveProgress( e.detail.time ) )
	return null
}

<VideoPlayer src="/video.m3u8" panel={<WatchProgress />} />
```
The hook subscribes once per event type and unsubscribes on unmount. `useVideoPlayerInstance()` returns the same player API that `ref` gives you.

**Ref** - `ref` receives the `VideoPlayerInstance`: `on`, `once`, `off` and `fire`, plus `play()`, `pause()`, `seekTo()` and the other controls. Listeners can be added straight away, before the media has loaded. `on` returns a function that removes the listener.
```tsx
import { useEffect, useRef } from 'react'
import { VideoPlayer, type VideoPlayerInstance } from '@infyn8/react/video-player'

function Player () {
	const playerRef = useRef<VideoPlayerInstance>( null )

	useEffect( () => playerRef.current?.on( 'seeked', ( e ) => console.log( 'seeked to', e.detail.time ) ), [] )

	return <VideoPlayer ref={playerRef} src="/video.m3u8" />
}
```

### Canceling an action
Block seeking past the first 60 seconds, whether the seek comes from the timeline, the keyboard, a button or `seekTo()`:
```tsx
<VideoPlayer
	src="/video.m3u8"
	onBeforeSeek={( e ) => {
		if ( e.detail.to > 60 ) e.preventDefault()
	}}
/>
```

### Custom events
Declare your own events by merging into `VideoPlayerEventMap`. Name them `'scope:action'` so they get a readable prop name: `'ad:start'` → `onAdStart`.
```ts
declare module '@infyn8/react/video-player' {
	interface VideoPlayerEventMap {
		'ad:start': { adId: string }
		'ad:end': void
	}
}
```
Fire them through the instance; they reach props, the hook and `on()` like built-in events, with typed `detail`:
```tsx
playerRef.current?.fire( 'ad:start', { adId: 'preroll-1' } )

<VideoPlayer ref={playerRef} src="/video.m3u8" onAdStart={( e ) => console.log( e.detail.adId )} />
```

### Listening to everything
`'*'` receives every event, after that event's own listeners. This is handy for analytics:
```ts
const NOISY = new Set( ['timeupdate', 'progress'] )

useEffect( () => playerRef.current?.on( '*', ( e ) => {
	if ( !NOISY.has( e.type ) ) analytics.track( `video_${e.type}`, e.detail )
} ), [] )
```

## Logging
See the [Logging guide](https://rohithrohith.github.io/buffed-renderer/docs/logging) for log levels, per-player overrides, custom handlers and log scopes.

## Run Application
```sh
run run dev
```

## Credits
Parts of this project are written with the help of [Claude Code](https://claude.com/claude-code). I'm happy to credit it here; commits just don't carry `Co-Authored-By` trailers.