import { useStoreWithEqualityFn } from 'zustand/traditional'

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
	return useStoreWithEqualityFn( store, () => selector( store.getPublicState() ), isEqual )
}
