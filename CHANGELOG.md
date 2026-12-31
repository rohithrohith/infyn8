# @infyn8/react

## 0.2.0

### Minor Changes

- 204a074: New `@infyn8/react/utils` entry: helpers for time (`formatTime`, `parseTime`), WebVTT and SRT (`parseVtt`, `srtToVtt`, `parseChaptersVtt`), chapters, cue text and spritesheet thumbnails. It has no React or DOM dependency, so it works in server components.
  
  New `@infyn8/react/media` entry: browser media tools built on a media handle. `openMedia` opens a video file, URL or Blob; `captureFrame`, `extractFrames`, `createSpritesheet` (which plugs straight into the player's `preview` prop) and `pickPoster` turn it into images; plus element and browser-support helpers. Regular files only: HLS and DASH sources are rejected with a typed `MediaToolError`.
  
  Smaller bundles: the package is now built per module, so importing a single export no longer pulls in the rest of its entry.

## 0.1.0

### Minor Changes

- 82f6d8d: New `type` prop for the source's MIME type. Set `type="application/x-mpegURL"` to play an HLS URL that doesn't contain `.m3u8` (or `format=m3u8`) through hls.js.
- f44ffd2: Initial release of the video player (`@infyn8/react/video-player`):
  
  - `VideoPlayer` component with a styled default layout (`@infyn8/react/video-player/styles.css`) and themeable CSS variables
  - Ejectable: replace any control, overlay or icon, or build your own layout from the player's parts
  - HLS streaming through the optional `hls.js` peer, loaded only for HLS sources, with quality levels
  - Live streams (infinite duration) hide the timeline and expose `isLive` in player state; the time display shows a live dot (grey while behind the live edge) and goes to the live edge when clicked
  - Chapters (including non-playable chapters that seeking skips) and timeline events
  - Captions and transcripts
  - Keyboard shortcuts with configurable bindings and a shortcuts overlay
  - Picture-in-Picture, fullscreen and opt-in casting
  - Typed events as props, a hook and on the player instance, including cancelable `before:*` events and custom events
  - Imperative player instance through `ref` (`play`, `pause`, `seekTo` and more)
  - Accessible controls, translatable strings and configurable logging
  - Isolated state per player, so several players can share a page; SSR-safe with a `"use client"` entry
- c9b5e2a: The video now takes the media's own aspect ratio instead of a fixed 16:9, so 4:3, portrait and ultra-wide media no longer get bars around them. For a fixed box, set `aspect-ratio` on `.infyn8__video` (see Theming → Sizing).

### Patch Changes

- 3bb66c2: Fatal hls.js errors now show the error overlay with Retry, as broken MP4s already did. A missing or unreachable HLS stream used to leave the player loading forever, and fatal network errors mid-stream were retried with no limit. Network errors now stop playback once hls.js's own retries are spent, and a fatal media error is recovered once per buffered fragment. `state.error` holds the hls.js error's `details` as its `code`.
- 42c664a: HLS now plays through hls.js wherever it can run, even in browsers that can also play HLS themselves. Chrome versions with built-in HLS were playing every stream natively, so the quality menu showed only Auto, `quality:levels` and `quality:change` never fired, and hls.js error recovery didn't run. Safari on macOS and iPad also use hls.js now, so HLS errors there fire with `source: 'hls'`. iPhone keeps native playback (and AirPlay) and never loads hls.js. Without hls.js installed, or where it can't run, the player falls back to native playback as before.
- 00a7c56: While the duration is unknown, as with a live stream, `seekTo()` (and Home, chapter navigation and frame steps) seeks within the seekable window instead of jumping to the start, End goes to the live edge, `seekToPercent()` and the number keys don't seek, and hovering the timeline no longer shows `Infinity:NaN:NaN`.
- da2c5d5: While the duration is unknown, as with a live stream, pressing on the timeline no longer throws an error, and `defaults.start_percent` is ignored instead of breaking metadata loading.
- 071b1ff: The timeline no longer pushes its playhead and event markers out of the player (and the page sideways) while the duration is unknown, as with a live stream. They show up once a finite duration comes in.
