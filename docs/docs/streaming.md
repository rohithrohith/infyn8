---
title: Streaming (HLS)
---

# Streaming (HLS)

Pass an HLS playlist as `src` and the player streams it:

```tsx
<VideoPlayer src="https://example.com/stream.m3u8" />
```

A source counts as HLS when its URL contains `.m3u8` or `format=m3u8`. Any other URL is set on the `<video>` element as is.

For an HLS URL without `.m3u8`, pass its type:

```tsx
<VideoPlayer src="https://example.com/hls/stream/" type="application/x-mpegURL" />
```

`application/vnd.apple.mpegurl` works too. `<source>` children go into the `<video>` element as they are and never go through hls.js, so pass HLS sources as `src`.

## How a stream is played

1. **hls.js first.** The player loads [hls.js](https://github.com/video-dev/hls.js) on demand, the first time an HLS source is played, and uses it wherever it can run: Chrome, Edge, Firefox, Safari on macOS and iPad. That includes browsers that can also play HLS themselves, so the quality menu and hls.js error recovery work there too. Pages without an HLS source never download it.
2. **iPhone** plays HLS natively: the URL is set as `video.src` and hls.js is not loaded. There hls.js would run on ManagedMediaSource, which turns off AirPlay.
3. **hls.js can't run** in the browser: the player falls back to `video.src`, so a browser with its own HLS support still plays the stream.
4. **hls.js not installed**: the player falls back to `video.src` and logs one warning per page, under the `video-player:hls` scope, with the install command. In browsers without native HLS (Firefox, and Chrome versions without it) the stream won't play until you install it.

hls.js is an optional peer dependency, so install it yourself if you play HLS:

```sh
npm install hls.js
```

Each player gets its own hls.js instance. Changing `src` or unmounting the player destroys it, and the quality list resets for the next source.

## Quality

Once hls.js has parsed the playlist, the settings menu lists its quality levels. **Auto** (adaptive bitrate) is selected by default and shows the level playing right now, for example `Auto (720p)`. Picking a level locks playback to it; picking **Auto** again turns adaptive switching back on.

Quality is only available through hls.js. With native HLS playback (iPhone, or anywhere hls.js isn't installed or can't run) the browser picks the quality, and the menu shows only **Auto**.

Two events report quality:

| Event | `detail` | Fired when |
|---|---|---|
| `quality:levels` | `{ levels: QualityLevel[] }` | The playlist is parsed |
| `quality:change` | `{ level: number \| 'auto' }` | A level is picked, and on every adaptive switch while in Auto |

```tsx
<VideoPlayer
	src="https://example.com/stream.m3u8"
	onQualityLevels={( event ) => console.log( event.detail.levels.map( ( level ) => level.label ) )}
/>
```

## Live streams

A live stream has no known duration: `video.duration` is `Infinity`, and the player's `duration` stays `0`. While the duration is infinite, the timeline is hidden, including an exported `<Timeline />` in your own controls, and `state.isLive` is `true`. Markers, chapters and hover previews don't apply. The time display shows a red dot and the current time, with no duration or remaining time. Clicking it goes to the live edge, as End does. The dot turns grey while playback is behind the live edge: with hls.js, more than two segment durations (`#EXT-X-TARGETDURATION`) behind where hls.js plays live from; with native HLS, which doesn't report that, more than 30 seconds behind the end of the seekable range. `defaults.start_percent` is ignored too. If the stream later reports a finite duration, or a new source loads, the timeline comes back.

Seeking works within the stream's seekable window (`video.seekable`):

- `seekTo( time )` is clamped to the window, so Home goes to its oldest point.
- `seekToEnd()` and End go to the live edge.
- `seekToPercent()` and the number keys don't seek, since there's no duration to take a percentage of.

## Errors

hls.js errors fire the `error` event with `source: 'hls'`. Recoverable errors are logged as warnings. A fatal media error is recovered once, and again only after playback has buffered more of the stream. Any other fatal error, including network errors (hls.js has already retried those), stops playback. The error overlay then shows with Retry, and `state.error` holds the hls.js error's `details` (such as `'manifestLoadError'`) as its `code`.
