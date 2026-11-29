---
title: Casting
---

# Casting

The video player can cast to Chromecast and other Google Cast devices. Casting is **off by default**: until you turn it on, the player loads nothing Cast-related and shows no Cast button.

## Turning it on

For one player:
```tsx
<VideoPlayer src="/video.m3u8" cast />
```

For every player, with `configurePlayer`:
```ts
import { configurePlayer } from '@infyn8/react'

configurePlayer( { cast: true } )
```

The `cast` prop wins over `configurePlayer`, so `cast={false}` turns casting off for one player when it is on globally.

When casting is on, the player loads Google's Cast sender SDK the first time a Cast button mounts. The Cast button appears once the SDK reports that casting is available. If it never does, the button stays hidden:

- **Browser support.** The Cast sender SDK only works in Chromium-based browsers (Chrome, Edge and others). In other browsers, and during server-side rendering, nothing is loaded and no button is shown.
- **Once per page.** The SDK script is added to the page once, however many players you render. If your page already includes the script, the player reuses it. If you set `window.__onGCastApiAvailable` yourself, your callback still runs.
- **Timeout.** If the SDK isn't ready within 10 seconds, the player logs a warning under the `video-player:cast` [logging](./logging.md) scope and keeps the button hidden.

## Why it is opt-in

The Cast SDK is a **third-party script**, served from `https://www.gstatic.com/cv/js/sender/v1/cast_sender.js`. Loading it for every player would:

- **Send a request to Google** from every page with a player, so Google sees the visitor's IP address and the page that loaded it. That may need consent under your privacy policy or under laws such as the GDPR.
- **Run code you don't control** with your page's privileges, and add weight to every page load even when nobody casts.
- **Break under a strict Content Security Policy.** A CSP that doesn't allow `www.gstatic.com` blocks the script and logs CSP errors.

So you choose whether casting is worth that for your site.

## Content Security Policy

If your site sets a CSP, allow the SDK's origin in `script-src`:
```
Content-Security-Policy: script-src 'self' https://www.gstatic.com
```

The SDK loads more scripts from the same origin, so allow the origin, not just the single file.
