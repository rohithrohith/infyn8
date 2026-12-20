---
'@infyn8/react': patch
---

HLS now plays through hls.js wherever it can run, even in browsers that can also play HLS themselves. Chrome versions with built-in HLS were playing every stream natively, so the quality menu showed only Auto, `quality:levels` and `quality:change` never fired, and hls.js error recovery didn't run. Safari on macOS and iPad also use hls.js now, so HLS errors there fire with `source: 'hls'`. iPhone keeps native playback (and AirPlay) and never loads hls.js. Without hls.js installed, or where it can't run, the player falls back to native playback as before.
