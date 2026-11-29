---
title: Logging
---

# Logging

All components log through a shared logger. The default level is `'warn'`, so only warnings and errors are shown. Levels from lowest to highest are `debug`, `info`, `warn`, `error` and `silent`; a level shows itself and everything above it.

Set the level globally:
```ts
import { configureLogger } from '@infyn8/react'

configureLogger( { level: 'debug' } )
```

Override it for a single player (this wins over the global settings):
```tsx
<VideoPlayer src="/video.m3u8" logger={{ level: 'silent' }} />
```

Send errors to a tracker such as Sentry while keeping console output for the other levels:
```ts
import * as Sentry from '@sentry/react'
import { configureLogger, getLoggerConfig } from '@infyn8/react'

const consoleHandler = getLoggerConfig().handler

configureLogger( {
	handler: ( entry ) => {
		if ( entry.level === 'error' ) {
			Sentry.captureMessage( entry.message, { level: 'error', extra: { scope: entry.scope, args: entry.args } } )
		}
		consoleHandler( entry )
	},
} )
```

Log entries carry a `scope`, printed as `[infyn8:<scope>]`. Scopes in use:
- `video-player` - general playback, seeking and media errors
- `video-player:hls` - HLS stream errors, and a one-time warning when an HLS source needs hls.js but it isn't installed
- `video-player:keyboard` - invalid bindings (error) and key conflicts (warn), each logged once per player; at `debug`, each key press and the action it ran
- `video-player:seek` - at `debug`, each seek rule's decision (from, requested and resolved time)
- `video-player:events` - errors thrown by event listeners
- `video-player:fullscreen` - fullscreen and orientation lock
- `video-player:pip` - Picture-in-Picture
- `video-player:cast` - Chromecast, including a warning when the Cast SDK doesn't load within 10s

Inside custom player components, `useVideoPlayerLogger()` from `@infyn8/react/video-player` returns the player's logger, and `createLogger()` creates a standalone one.
