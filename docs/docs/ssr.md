---
title: SSR & Next.js
---

# SSR & Next.js

The player is safe to import and render on the server. Nothing touches `window`, `document` or `navigator` when the module loads or during render, so `renderToString` and streaming SSR produce the player's markup without errors.

Playback happens on the client only. The server markup is the player's shell (root element, `<video>`, `<track>`s, controls); the media source, hls.js, media listeners and keyboard shortcuts are attached once the component mounts in the browser.

## Next.js (App Router)

`@infyn8/react/video-player` starts with `"use client"`, so a Server Component can render `VideoPlayer` directly when it only passes serializable props:

```tsx title="app/page.tsx"
import { VideoPlayer } from '@infyn8/react/video-player'
import '@infyn8/react/video-player/styles.css'

export default function Page () {
	return <VideoPlayer src="https://example.com/stream.m3u8" />
}
```

Event handlers (`onPlay`, `onChapterChange`, ...), a `ref` and custom components are functions, which can't cross from a Server Component to a Client Component. Pass those from a Client Component of your own:

```tsx title="app/components/Player.tsx"
'use client'

import { VideoPlayer, type VideoPlayerProps } from '@infyn8/react/video-player'
import '@infyn8/react/video-player/styles.css'

export default function Player ( props: VideoPlayerProps ) {
	return <VideoPlayer {...props} />
}
```

Use it from any Server Component or page, and add the handlers inside it:

```tsx title="app/page.tsx"
import Player from './components/Player'

export default function Page () {
	return <Player src="https://example.com/stream.m3u8" />
}
```

There is no need for `next/dynamic` with `ssr: false`. The Pages Router works the same way without the `'use client'` line.

## What renders on the server

- **Props** reach the player's state after mount. `keyboard`, `options`, `timelineData` and the other configuration props apply from the first client effect, so the server markup uses the defaults and the [`configurePlayer()`](./configuration.md) config.
- **Shortcut labels** (`aria-keyshortcuts`, tooltips, the shortcuts dialog) render for a non-Mac platform on the server and while hydrating, then switch to `⌘` on macOS. This keeps the hydrated markup identical to the server's.
- **Device state** such as [`data-touch` and `data-narrow`](./theming.mdx) is absent on the server and set after mount.
- **Popups and tooltips** are portals and render nothing on the server; they open in the browser only.

## StrictMode

The player works under `<StrictMode>`: the development double mount leaves one set of media listeners, one hls.js instance, one keyboard shortcut registration and one copy of each track, and event handler props such as `onPlay` are called once per event.
