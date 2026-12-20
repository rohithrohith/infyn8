---
'@infyn8/react': patch
---

While the duration is unknown, as with a live stream, `seekTo()` (and Home, chapter navigation and frame steps) seeks within the seekable window instead of jumping to the start, End goes to the live edge, `seekToPercent()` and the number keys don't seek, and hovering the timeline no longer shows `Infinity:NaN:NaN`.
