---
"@infyn8/react": minor
---

New `@infyn8/react/utils` entry: helpers for time (`formatTime`, `parseTime`), WebVTT and SRT (`parseVtt`, `srtToVtt`, `parseChaptersVtt`), chapters, cue text and spritesheet thumbnails. It has no React or DOM dependency, so it works in server components.

New `@infyn8/react/media` entry: browser media tools built on a media handle. `openMedia` opens a video file, URL or Blob; `captureFrame`, `extractFrames`, `createSpritesheet` (which plugs straight into the player's `preview` prop) and `pickPoster` turn it into images; plus element and browser-support helpers. Regular files only: HLS and DASH sources are rejected with a typed `MediaToolError`.

Smaller bundles: the package is now built per module, so importing a single export no longer pulls in the rest of its entry.
