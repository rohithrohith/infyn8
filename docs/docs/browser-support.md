---
title: Browser support
---

# Browser support

The player targets current versions of Chrome, Edge, Firefox and Safari, on desktop and mobile. The package ships ES2022 JavaScript, so it doesn't run in Internet Explorer or other browsers without ES modules.

| | Chrome / Edge | Firefox | Safari (macOS) | Safari (iPhone) | Safari (iPad) |
| --- | --- | --- | --- | --- | --- |
| MP4, WebM | ✓ | ✓ | ✓ (MP4) | ✓ (MP4) | ✓ (MP4) |
| HLS | hls.js | hls.js | hls.js | native | hls.js |
| Quality menu | ✓ | ✓ | ✓ | Auto only | ✓ |
| Fullscreen | ✓ | ✓ | ✓ | fills the page, see below | ✓ |
| Picture-in-Picture | ✓ | – (button hidden) | ✓ | where supported | where supported |
| Casting (opt-in) | ✓ | – | – | – | – |

Other browsers built on Chromium (Opera, Brave, Samsung Internet) behave like Chrome.

## HLS

HLS plays through the optional [hls.js](./installation.mdx#hlsjs-optional-for-hls) peer wherever it can run, including Safari on macOS and iPad, and Chrome versions that can also play HLS themselves. iPhone plays HLS natively, so AirPlay keeps working, and hls.js is never loaded there. With native HLS the browser picks the quality, so the quality menu only offers **Auto**. Without hls.js installed, browsers with their own HLS support still play the stream natively. See [Streaming (HLS)](./streaming.md).

## Fullscreen

The player uses the element Fullscreen API, so its own controls, captions and overlays stay visible in fullscreen.

**iPhone** has no element Fullscreen API. There the fullscreen button makes the player fill the page instead: it is fixed over the page, the page stops scrolling, and Safari's toolbars stay visible. The player's controls keep working.

### Inline playback on iPhone

Without the `playsinline` attribute, iPhone Safari plays every video in its **native fullscreen player** as soon as playback starts. That player draws its own controls, so the player's custom controls, chapters, timeline events and overlays aren't shown until the viewer leaves it. Pass `playsInline` to keep playback inside the page:

```tsx
<VideoPlayer src="/video.m3u8" playsInline />
```

Like other `<video>` attributes, `playsInline` is passed straight to the `<video>` element. iPad plays inline either way.

## Picture-in-Picture

The PiP button only shows where the browser has the standard Picture-in-Picture API (`document.pictureInPictureEnabled`). Firefox doesn't have it, so the button is hidden there. `togglePiP()` does nothing in those browsers.

## Casting

[Casting](./casting.md) uses Google's Cast sender SDK, which only works in Chromium-based browsers (Chrome, Edge and others). Elsewhere the Cast button stays hidden.
