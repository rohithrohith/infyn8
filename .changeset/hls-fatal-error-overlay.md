---
'@infyn8/react': patch
---

Fatal hls.js errors now show the error overlay with Retry, as broken MP4s already did. A missing or unreachable HLS stream used to leave the player loading forever, and fatal network errors mid-stream were retried with no limit. Network errors now stop playback once hls.js's own retries are spent, and a fatal media error is recovered once per buffered fragment. `state.error` holds the hls.js error's `details` as its `code`.
