import type { Emitter } from '../shared/events/emitter'
import type { VideoPlayerEventMap } from './events'
import type { VideoPlayerState } from './state'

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
	/** Mutes; the volume level is kept. */
	mute (): void
	/** Unmutes; at volume 0 it brings back the last audible volume. */
	unmute (): void
	setPlaybackRate ( rate: number ): void
	toggleFullscreen (): Promise<void>
	togglePiP (): Promise<void>
	/** Shows the captions track with this `id` (from `state.captions.tracks`), or turns captions off for `null`. */
	selectCaptions ( id: number | null ): void
	/** Locks HLS playback to the level at this index in `state.qualityLevels`, or turns adaptive bitrate on for `'auto'`. */
	setQuality ( level: number | 'auto' ): void
	/** Seeks to the start of the next playable chapter. */
	nextChapter (): void
	/** Seeks to the start of the current chapter; within its first 3 seconds, to the previous playable one. */
	prevChapter (): void

	/**
	 * Calls `listener( value, previous )` whenever `selector( state )` changes, compared with `isEqual`
	 * (default `Object.is`). Returns the unsubscribe function.
	 */
	subscribe<T> (
		selector: ( state: Readonly<VideoPlayerState> ) => T,
		listener: ( value: T, previous: T ) => void,
		isEqual?: ( a: T, b: T ) => boolean,
	): () => void

	/** A read-only snapshot of the public player state; the same object `useVideoPlayerState` reads, kept while nothing in it changes. */
	readonly state: Readonly<VideoPlayerState>
	readonly video: HTMLVideoElement | null
	readonly container: HTMLElement | null
}
