import { useRef } from 'react'
import { useStore } from 'zustand'

import { useVideoPlayerStoreInstance } from '../contexts/VideoPlayerContext'
import type { VideoPlayerState } from '../video-player/state'

/**
 * Reads the player's public state; it must render inside a `VideoPlayer`. The component re-renders only when
 * `isEqual` (default `Object.is`) says the selected value changed, so select what you need, or pass a shallow
 * comparison when the selector builds a new object.
 */
export function useVideoPlayerState<T> (
	selector: ( state: Readonly<VideoPlayerState> ) => T,
	isEqual: ( a: T, b: T ) => boolean = Object.is,
): T {
	const store = useVideoPlayerStoreInstance( 'useVideoPlayerState' )
	// Hands back the previous value while `isEqual` holds, so the selection is stable and nothing re-renders.
	// Built on `useStore` rather than `zustand/traditional`, which needs an extra package on zustand 5.
	const previous = useRef<{ value: T } | null>( null )
	return useStore( store, () => {
		const next = selector( store.getPublicState() )
		if ( previous.current && isEqual( previous.current.value, next ) ) return previous.current.value
		previous.current = { value: next }
		return next
	} )
}
