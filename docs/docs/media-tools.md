---
title: Media tools
---

# Media tools

`@infyn8/react/media` captures frames, thumbnails, spritesheets and posters from a video in the browser, without a server and without extra dependencies. It also has small helpers for media elements and browser support.

```ts
import { openMedia, captureFrame } from '@infyn8/react/media'
```

The tools run in the browser, but importing the entry doesn't touch `window` or `document`, so it's safe in code that also runs on the server. Like `/utils`, it's built per module: you ship only what you import.

## Open a media file

Every tool works on a **media handle** from `openMedia`. It takes a URL, or a `File` or `Blob` (from a file input or a drop), and resolves once the first frame can be decoded:

```ts
const media = await openMedia( 'https://cdn.example.com/video.mp4', { crossOrigin: 'anonymous' } )

media.duration     // 653.8 (seconds)
media.width        // 1024
media.height       // 576
media.aspectRatio  // 1.777…

// …capture frames…

media.dispose()
```

| Option | Default | Meaning |
| --- | --- | --- |
| `crossOrigin` | `null` | `'anonymous'` or `'use-credentials'` for media on another origin. Without it, frames can't be read; see [Cross-origin media](#cross-origin-media). |
| `timeout` | `15000` | Milliseconds to wait for the first frame before rejecting with `timeout`. |
| `signal` | none | An `AbortSignal` that cancels the load, rejecting with `aborted`. |

The handle loads the media into its own hidden `<video>`, separate from any player on the page. Call `dispose()` when you're done to free the decoder and the network connection; it also revokes the object URL made for a `File` or `Blob`, and rejects any work still queued with `disposed`. Calling it twice is fine, and `media.disposed` tells you whether it has run.

In React, open the handle in an effect and dispose of it in the cleanup:

```tsx
useEffect( () => {
	const controller = new AbortController()
	let media: MediaHandle | undefined
	openMedia( file, { signal: controller.signal } ).then( ( opened ) => {
		media = opened
		setMedia( opened )
	} )
	return () => {
		controller.abort()
		media?.dispose()
	}
}, [file] )
```

To read only the duration and size, `getMediaMetadata( source, options? )` opens the file, reads them and disposes of the handle for you:

```ts
const { duration, width, height, aspectRatio } = await getMediaMetadata( file )
```

## Capture a frame

`captureFrame( media, time, options? )` seeks to `time` (in seconds, clamped to the media) and resolves with the frame as an image `Blob`:

```ts
const blob = await captureFrame( media, 12.5, { width: 640 } )
image.src = URL.createObjectURL( blob )
```

| Option | Default | Meaning |
| --- | --- | --- |
| `width` | the video's width | Output width in px. Given alone, the height follows the aspect ratio. |
| `height` | the video's height | Output height in px. Given alone, the width follows the aspect ratio. |
| `type` | `'image/jpeg'` | `'image/jpeg'`, `'image/png'` or `'image/webp'`. |
| `quality` | `0.85` | Encoder quality from 0 to 1, for JPEG and WebP. |
| `signal` | none | Cancels the capture, rejecting with `aborted`. |

Work on one handle runs **one job at a time, in call order**: a handle has one `<video>`, which shows one frame at a time. Starting several captures at once is fine; they resolve in order, each with its own frame. For work in parallel, open more handles.

To capture what a player is showing, pass its current time:

```ts
const blob = await captureFrame( media, player.current?.video?.currentTime ?? 0 )
```

## Extract frames

`extractFrames( media, options )` captures many frames, one at a time, as an async generator. Pick the frames with exactly one of:

- `every`: seconds between frames, starting at 0
- `count`: frames spread evenly over the media, each from the middle of its segment (which skips the black frame many videos start with)
- `times`: the times to capture, in seconds

It also takes `width`, `height`, `type`, `quality` and `signal`, as `captureFrame` does.

```tsx
const thumbnails: { time: number, url: string }[] = []
for await ( const { time, blob } of extractFrames( media, { count: 10, width: 320 } ) ) {
	thumbnails.push( { time, url: URL.createObjectURL( blob ) } )
}
```

Each frame arrives as soon as it's ready, so you can show them as they come. Breaking out of the loop, or aborting `signal`, stops after the current frame. Each frame takes its own turn in the handle's queue, so a `captureFrame` started meanwhile isn't kept waiting for the whole run.

## Spritesheets

`createSpritesheet( media, options? )` draws a tile every few seconds into one image, in the layout the player's [timeline preview](./quick-start.mdx#timeline-preview) reads. It returns the image along with the matching `preview` options, so you can plug it straight into the player:

```tsx
const { blob, preview } = await createSpritesheet( media, { onProgress: ( done, total ) => setProgress( done / total ) } )

<VideoPlayer src={src} preview={{ ...preview, src: URL.createObjectURL( blob ) }} />
```

| Option | Default | Meaning |
| --- | --- | --- |
| `every` | `2` | Seconds between tiles; the same default as the player's preview. |
| `columns` | `10` | Tiles per row. |
| `width` | `160` | Tile width in px. The height follows the aspect ratio. |
| `type`, `quality` | `'image/jpeg'`, `0.85` | As in `captureFrame`. |
| `signal` | none | Cancels the sheet, rejecting with `aborted`. |
| `onProgress` | none | Called with `( done, total )` after each tile. |

The result has:

- `blob`: the sheet image, tiles left to right, then top to bottom
- `preview`: `{ variant: 'spritesheet', interval, columns, rows, thumbWidth, thumbHeight }`; add `src`
- `toVtt( imageUrl )`: a thumbnails WebVTT file with one `imageUrl#xywh=x,y,w,h` cue per tile, for other players

To make the sheet once and serve it, upload `blob` (and the VTT, if another player needs it) and store `preview` alongside the video.

Browsers can't draw a canvas larger than 16384 px on a side. A sheet that would be larger rejects with `too-large` before any work starts; use a larger `every`, a smaller `width` or more `columns`. For a long video, an `every` of 5 or 10 seconds is usually plenty.

## Pick a poster

`pickPoster( media, options? )` picks a representative frame for a poster. It samples `candidates` frames (default `8`) between 10% and 90% of the duration, skips frames that are mostly black, white or flat (fades, title cards on a plain background), and picks the one with the most detail. When none qualifies, it falls back to the middle frame.

```tsx
const { time, blob } = await pickPoster( media, { width: 1280 } )

<VideoPlayer src={src} poster={URL.createObjectURL( blob )} />
```

It takes `candidates`, `width`, `type`, `quality` and `signal`. Candidates are compared on small downscales; only the chosen frame is encoded at the full size.

## Element and support helpers

These take any `<video>` or `<audio>` element, such as `player.current.video`, or nothing at all:

| Helper | Returns |
| --- | --- |
| `getBufferedRanges( el )` | The buffered ranges as `{ start, end }[]`, in seconds. |
| `getBufferedEnd( el )` | The end of the buffered range around the playhead, or `null` when the playhead is outside every range. |
| `isLive( el )` | `true` when the element plays a live stream (its duration is `Infinity`). |
| `getSourceType( src, type? )` | `'hls'` for a URL containing `.m3u8` or `format=m3u8` or an HLS MIME type, `'dash'` for `.mpd` or `application/dash+xml`, otherwise `'native'`. The player uses the same rule. |
| `supportsNativeHls()` | Whether a `<video>` plays HLS without hls.js (Safari, iOS). |
| `isPictureInPictureSupported()` | Whether the browser has the Picture-in-Picture API. |
| `isFullscreenSupported()` | Whether the page may put an element in fullscreen. |

The support checks return `false` on the server.

## Cross-origin media

A browser won't let a page read pixels from a video on another origin unless the server allows it. Reading such a frame rejects with `tainted`. To capture frames from media on a CDN or another domain:

1. Pass `crossOrigin: 'anonymous'` to `openMedia` (or `'use-credentials'` when the media needs cookies).
2. Serve the media with CORS headers that allow your page, for example `Access-Control-Allow-Origin: https://app.example.com` (or `*` for anonymous requests).

Both are needed: without the option the browser doesn't send a CORS request, and without the header it refuses the response. A `File` or `Blob` is always same-origin, so it needs neither.

## Regular files only

The tools work with files a `<video>` plays on its own: MP4, WebM, and anything else the browser supports natively. HLS (`.m3u8`) and DASH (`.mpd`) streams are rejected with `unsupported-source` before anything loads, since a plain `<video>` can't play them in most browsers. To make thumbnails for a stream, run the tools on an MP4 rendition of it, or make them on the server.

## Errors

Every tool rejects with a `MediaToolError`. Its `code` says what went wrong and its `message` how to fix it:

| `code` | Meaning |
| --- | --- |
| `load-failed` | The media failed to load: the URL isn't reachable, or the browser can't play the format. |
| `unsupported-source` | An HLS or DASH source. |
| `tainted` | The frame can't be read: cross-origin media without `crossOrigin` or CORS headers. |
| `aborted` | The `signal` was aborted. |
| `timeout` | The first frame didn't load within `timeout`. |
| `disposed` | The handle was disposed before or during the work. |
| `too-large` | The spritesheet would be larger than the browser allows. |

```ts
try {
	await captureFrame( media, 10 )
} catch ( error ) {
	if ( error instanceof MediaToolError && error.code === 'tainted' ) showCorsHelp()
	else throw error
}
```

`extractFrames` also throws a `TypeError` unless exactly one of `every`, `count` or `times` is given.
