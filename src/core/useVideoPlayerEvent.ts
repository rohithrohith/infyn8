import { useEffect, useLayoutEffect, useRef } from 'react'

import type { CustomEventName, CustomPlayerEvent, Dispose, WildcardHandler } from '../shared/events/emitter'
import type { VideoPlayerEventHandler, VideoPlayerEventMap } from '../video-player/events'
import type { VideoPlayerInstance } from '../video-player/instance'
import { useVideoPlayerStoreInstance } from '../contexts/VideoPlayerContext'

type AnyHandler = ( e: CustomPlayerEvent<VideoPlayerInstance> ) => void
type UntypedOn = ( type: string, handler: AnyHandler ) => Dispose

/**
 * Listens for a player event while the calling component is mounted; it must render inside a `VideoPlayer`
 * (throws otherwise).
 * Subscribes once per `type`: passing a new `handler` on every render never re-subscribes.
 */
export function useVideoPlayerEvent<K extends keyof VideoPlayerEventMap & string> ( type: K, handler: VideoPlayerEventHandler<K> ): void
export function useVideoPlayerEvent ( type: '*', handler: WildcardHandler<VideoPlayerEventMap, VideoPlayerInstance> ): void
export function useVideoPlayerEvent<T extends string> ( type: CustomEventName<VideoPlayerEventMap, T>, handler: AnyHandler ): void
// The overloads type `handler`; the implementation only forwards events to it.
export function useVideoPlayerEvent ( type: string, handler: ( e: never ) => void ): void {
	const { emitter } = useVideoPlayerStoreInstance( 'useVideoPlayerEvent' )
	const handlerRef = useRef( handler )

	useLayoutEffect( () => {
		handlerRef.current = handler
	} )

	useEffect( () => ( emitter.on as UntypedOn )( type, ( e ) => ( handlerRef.current as AnyHandler )( e ) ), [emitter, type] )
}
