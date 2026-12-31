---
title: Utilities
---

# Utilities

`@infyn8/react/utils` holds the helpers the player uses for time, WebVTT, chapters and thumbnails. They don't need React or a DOM, so they work anywhere: on the server, in a Server Component, in a worker or in tests.

```ts
import { formatTime, parseVtt } from '@infyn8/react/utils'
```

The package is built per module, so you only ship the helpers you import: `formatTime` on its own is well under 1 kB.

## Time

### `formatTime( seconds, options? )`

Formats seconds as a clock time, rounding down to the second. Hours show only when there are any, unless `hours: 'always'` is set; `pad: true` pads the leading unit to two digits.

```ts
formatTime( 83 )                                  // '1:23'
formatTime( 3723 )                                // '1:02:03'
formatTime( 83, { pad: true } )                   // '01:23'
formatTime( 83, { pad: true, hours: 'always' } )  // '00:01:23'
formatTime( -5 )                                  // '- 0:05'
formatTime( NaN )                                 // '0:00'
```

Negative input gets a `- ` prefix. `NaN` and `Infinity` format as zero.

### `parseTime( input )`

Parses a time in seconds from a number or a string, and returns `null` for anything it doesn't understand. It never throws, so it's safe on user input such as a `?t=` query parameter.

```ts
parseTime( 90 )             // 90
parseTime( '45.5' )         // 45.5
parseTime( '1:30' )         // 90
parseTime( '01:02:03' )     // 3723
parseTime( '1:02:03.250' )  // 3723.25
parseTime( '1h2m3s' )       // 3723
parseTime( '2m' )           // 120
parseTime( '30s' )          // 30
parseTime( '1:75' )         // null: 60 seconds or more
parseTime( '-5' )           // null
```

## WebVTT and SubRip

### `parseVtt( text )`

Parses the cues of a WebVTT file into `{ id?, startTime, endTime, text, settings? }` objects, with times in seconds. It handles a BOM, CRLF line endings, the `WEBVTT` header, `NOTE`, `STYLE` and `REGION` blocks, cue ids, `mm:ss.mmm` and `hh:mm:ss.mmm` timestamps, cue settings and multi-line text. Malformed cues are skipped instead of throwing.

```ts
const cues = parseVtt( await ( await fetch( '/subtitles/en.vtt' ) ).text() )
// [{ id: 'intro', startTime: 0, endTime: 4.5, text: 'Hello <b>there</b>', settings: 'align:start' }, …]
```

`text` keeps the cue markup. Pass it through [`sanitizeCueHtml`](#sanitize-cue-html) before rendering it as HTML, or [`stripCueMarkup`](#strip-cue-markup) for plain text.

### `srtToVtt( text )`

Converts SubRip (`.srt`) text to WebVTT: adds the `WEBVTT` header and turns `00:00:01,000` timestamps into `00:00:01.000`. Cue numbers stay as cue ids. Use it to play `.srt` subtitles in the player, which (like the browser) only reads WebVTT:

```tsx
const vtt = srtToVtt( await ( await fetch( '/subtitles/en.srt' ) ).text() )
const src = URL.createObjectURL( new Blob( [vtt], { type: 'text/vtt' } ) )

<VideoPlayer src="/video.mp4">
	<track kind="subtitles" src={src} srcLang="en" label="English" />
</VideoPlayer>
```

### `parseChaptersVtt( text )`

Parses a chapters WebVTT file into the `TimelineChapter` objects `timelineData.chapters` takes. The `id` is the cue id, or `chapter-<n>` (counting from 1) without one; the `title` is the cue text without markup.

```tsx
const chapters = parseChaptersVtt( chaptersVtt )

<VideoPlayer src="/video.mp4" timelineData={{ chapters }} />
```

Passing chapters as data, rather than as a `<track kind="chapters">`, lets you add `playable`, `pauseOnEnter` and the other chapter options. See [Chapters and timeline events](./quick-start.mdx#chapters-and-timeline-events).

## Chapters

### `normalizeChapters( chapters, duration? )`

Sorts chapters by start time and fills the gaps with `General Chapter <n>` fillers (ids `filler-<n>`): between chapters, and before the first and after the last when `duration` is given. This is what the timeline draws.

```ts
normalizeChapters( [{ id: 'b', title: 'Middle', startTime: 30, endTime: 60 }], 90 )
// [
//   { id: 'filler-1', title: 'General Chapter 1', startTime: 0, endTime: 30 },
//   { id: 'b', title: 'Middle', startTime: 30, endTime: 60 },
//   { id: 'filler-2', title: 'General Chapter 2', startTime: 60, endTime: 90 },
// ]
```

### `findChapterAt( chapters, time )`

The chapter playing at `time`, or `undefined`. A chapter's `startTime` is inclusive and its `endTime` exclusive, so at a boundary the later chapter wins.

```ts
findChapterAt( chapters, 30 )?.title  // 'Middle'
```

### `getChapterSeekTarget( chapters, time )`

Where a seek to `time` lands, the way the player resolves it: inside a run of locked chapters (`playable: false`) that's 5 seconds before the run starts (not before 0); anywhere else, `time` itself. Use it to keep your own seek controls consistent with the player's.

```ts
const chapters = [
	{ id: 'free', title: 'Free', startTime: 0, endTime: 60 },
	{ id: 'locked', title: 'Members only', startTime: 60, endTime: 120, playable: false },
]
getChapterSeekTarget( chapters, 90 )  // 55
getChapterSeekTarget( chapters, 20 )  // 20
```

## Cue text

### `sanitizeCueHtml( html )` {#sanitize-cue-html}

Makes cue text safe to render as HTML: keeps only the WebVTT tags `b`, `i`, `u`, `c`, `v`, `ruby` and `rt`, without attributes, and escapes all text. The player's captions and transcript use it.

```ts
sanitizeCueHtml( '<b>Hi</b> <img src=x onerror=alert(1)>' )  // '<b>Hi</b> '
```

Without `DOMParser` (on the server), every tag is removed instead.

### `stripCueMarkup( html )` {#strip-cue-markup}

Cue text as plain text, for places that don't render HTML (an `aria-label`, a search index, a chapter title): removes every tag and decodes entities. Without `DOMParser`, tags are removed and entities stay as they are.

```ts
stripCueMarkup( '<v Roger>Tom &amp; Jerry</v>' )  // 'Tom & Jerry'
```

## Spritesheet thumbnails

### `getSpritesheetThumbnailStyle( time, options )`

The background styles that show the spritesheet tile for `time`, as the timeline preview does: `{ backgroundImage, backgroundPosition, backgroundSize, width, height }`, sizes in pixels. The options are the player's `preview` options; the defaults match it too (a tile every 2 s, 20 columns, 17 rows, 160×90 px tiles). It returns `null` unless `variant` is `'spritesheet'` and `src` is set.

```tsx
const options = { variant: 'spritesheet', src: '/preview/spritesheet.jpg' } as const

function ChapterThumbnail ( { time }: { time: number } ) {
	const style = getSpritesheetThumbnailStyle( time, options )
	return style ? <div style={style} /> : null
}
```

To make a spritesheet in the browser, see [`createSpritesheet`](./media-tools.md#spritesheets).

## Live streams

### `isBehindLiveEdge( position )`

Whether playback of a live stream is behind the live edge, by the rule the player's live indicator uses. Pass what you know: `currentTime`, the end of the last seekable range, and, when hls.js plays the stream, its `liveSyncPosition` and the playlist's target duration (`null` for anything you don't have).

```ts
const { currentTime, seekable } = video
isBehindLiveEdge( {
	currentTime,
	seekableEnd: seekable.length ? seekable.end( seekable.length - 1 ) : null,
	liveSyncPosition: hls?.liveSyncPosition ?? null,
	targetDuration: hls?.levels[hls.currentLevel]?.details?.targetduration ?? null,
} )
```

With hls.js values, playback is behind when it's more than two target durations from the live sync position. Otherwise it's behind when it's more than `NATIVE_LIVE_TOLERANCE` (30) seconds from the seekable end. With neither, it returns `false`. See [Live streams](./streaming.md#live-streams).
