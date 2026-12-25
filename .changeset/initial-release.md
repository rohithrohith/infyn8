---
'@infyn8/react': minor
---

Initial release of the video player (`@infyn8/react/video-player`):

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
