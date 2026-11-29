import type { StoreApi } from 'zustand/vanilla'
import type { Emitter } from '../shared/events/emitter'
import type { VideoPlayerStoreState } from '../types/video-player/player.types'
import type { VideoPlayerEventMap } from './events'

type VideoPlayerEmitter = Emitter<VideoPlayerEventMap, VideoPlayerInstance>

/** The imperative API of one video player. It is also the `player` on every event it fires. */
export interface VideoPlayerInstance {
	on: VideoPlayerEmitter['on']
	off: VideoPlayerEmitter['off']
	once: VideoPlayerEmitter['once']
	fire: VideoPlayerEmitter['fire']

	play (): Promise<void>
	pause (): Promise<void>
	togglePlay (): Promise<void>
	/** Seeks to `time` seconds, clamped to the duration and to playable chapters. */
	seekTo ( time: number ): void
	/** Sets the volume (0-1); `0` also mutes. */
	setVolume ( volume: number ): void
	setPlaybackRate ( rate: number ): void
	toggleFullscreen (): Promise<void>
	togglePiP (): Promise<void>

	/** A snapshot of the current player state. */
	readonly state: VideoPlayerStoreState
	readonly video: HTMLVideoElement | null
	readonly container: HTMLElement | null
}

export function createVideoPlayerInstance ( store: StoreApi<VideoPlayerStoreState>, emitter: VideoPlayerEmitter ): VideoPlayerInstance {
	const actions = () => store.getState().actions

	return {
		on: emitter.on,
		off: emitter.off,
		once: emitter.once,
		fire: emitter.fire,

		play: () => actions().play(),
		pause: () => actions().pause(),
		togglePlay: () => actions().togglePlay(),
		seekTo: ( time ) => actions().seekTo( time ),
		setVolume: ( volume ) => actions().setVolume( volume ),
		setPlaybackRate: ( rate ) => actions().setPlaybackRate( rate ),
		toggleFullscreen: () => actions().toggleFullScreen(),
		togglePiP: () => actions().handlePiPToggle( undefined ),

		get state () {
			return store.getState()
		},
		get video () {
			return store.getState().videoElement
		},
		get container () {
			return store.getState().videoContainerRef
		},
	}
}
