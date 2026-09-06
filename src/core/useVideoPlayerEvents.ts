import { useEffect } from 'react'

import type { EventCallback } from './eventBus'
import type { VideoPlayerEventKey } from '../constants/events'
import { useVideoPlayerEventBus } from '../contexts/VideoPlayerContext'

export function useVideoPlayerEvents () {
	const eventBus = useVideoPlayerEventBus()
	return { on: eventBus.on, off: eventBus.off, emit: eventBus.emit }
}

export function useVideoPlayerEvent ( key: VideoPlayerEventKey, callback: EventCallback ) {
	const eventBus = useVideoPlayerEventBus()

	useEffect( () => {
		eventBus.on( key, callback )
		return () => eventBus.off( key, callback )
	}, [eventBus, key, callback] )
}
