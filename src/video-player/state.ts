import type { QualityLevel, TimelineChapter, TrackProps, VideoPlayerStoreState } from '../types/video-player/player.types'

/** A subtitles or captions track. `id` is the track's index in `video.textTracks`, as in `'captions:change'`. */
export interface VideoPlayerTextTrack {
	id: number
	label: string
	language: string
	kind: string
}

export interface VideoPlayerCaptionsState {
	/** Captions are shown. */
	enabled: boolean
	/** Every subtitles and captions track of the current source. */
	tracks: readonly VideoPlayerTextTrack[]
	/** The track being shown; `null` while captions are off. */
	activeTrack: VideoPlayerTextTrack | null
}

export interface VideoPlayerError {
	/** The `MediaError` code, or `'unknown'`. */
	code: number | string
	message: string
}

/**
 * The public, read-only state of one video player. Read it with `useVideoPlayerState(selector)` inside the
 * player, or `ref.current.state` from outside. Times and durations are in seconds.
 */
export interface VideoPlayerState {
	/** The current source can play (`'ready'` fired); `false` again while a new source loads. */
	ready: boolean
	paused: boolean
	playing: boolean
	/** Playback reached the end and hasn't restarted. */
	ended: boolean
	/** Waiting for data. */
	buffering: boolean
	/** A seek or a timeline drag is in progress. */
	seeking: boolean
	currentTime: number
	/** `0` until the metadata is in. */
	duration: number
	/** The source is a live stream (its duration is infinite; `duration` stays `0`). The timeline is hidden. */
	isLive: boolean
	/** The end of the buffered range around the playhead. */
	bufferedEnd: number
	/** The real level (0-1), also while muted. */
	volume: number
	muted: boolean
	playbackRate: number
	/** The rates the speed menu offers. */
	playbackRateOptions: readonly number[]
	fullscreen: boolean
	pip: boolean
	captions: VideoPlayerCaptionsState
	chapters: readonly TimelineChapter[]
	/** Index into `chapters`; `-1` outside any chapter. */
	currentChapterIndex: number
	/** HLS quality levels; empty for non-HLS sources. */
	qualityLevels: readonly QualityLevel[]
	/** The selected level index, or `'auto'` while adaptive bitrate is on. */
	quality: number | 'auto'
	/** The level index actually playing; differs from `quality` while it is `'auto'`. `-1` until known. */
	activeQuality: number
	/** The last error that stopped playback (a media error, or a fatal hls.js error); `null` once a new source loads. */
	error: VideoPlayerError | null
	controlsVisible: boolean
}

const EMPTY: readonly never[] = []

const toTextTrack = ( video: HTMLVideoElement | null, track: TrackProps | TextTrack ): VideoPlayerTextTrack => ( {
	id: video ? Array.from( video.textTracks ).indexOf( track ) : -1,
	label: track.label,
	language: track.language,
	kind: track.kind,
} )

const toError = ( error: unknown ): VideoPlayerError | null => {
	if ( !error ) return null
	if ( typeof error === 'object' && 'code' in error && ( typeof error.code === 'number' || typeof error.code === 'string' ) ) {
		return { code: error.code, message: 'message' in error && typeof error.message === 'string' ? error.message : '' }
	}
	return { code: 'unknown', message: '' }
}

/** Maps the internal store state to the public {@link VideoPlayerState}. Pure: every call returns new objects. */
export function selectPublicState ( internal: VideoPlayerStoreState ): VideoPlayerState {
	const { videoElement, selectedTrack, areCaptionsEnabled } = internal
	const tracks = internal.tracks.map( ( track ) => toTextTrack( videoElement, track ) )
	const activeIndex = areCaptionsEnabled && selectedTrack && videoElement ? Array.from( videoElement.textTracks ).indexOf( selectedTrack ) : -1

	return {
		ready: internal.isReady,
		paused: internal.isPaused,
		playing: internal.isPlaying,
		ended: internal.showReplayBtn,
		buffering: internal.isBuffering,
		seeking: internal.isSeeking,
		currentTime: internal.currentTime,
		duration: internal.duration,
		isLive: internal.isLive,
		bufferedEnd: internal.buffered,
		volume: internal.volume,
		muted: internal.isMuted,
		playbackRate: internal.playbackRate,
		playbackRateOptions: internal.playbackRateOptions ?? EMPTY,
		fullscreen: internal.isInFullscreenMode,
		pip: internal.isPiPActive,
		captions: {
			enabled: areCaptionsEnabled,
			tracks,
			activeTrack: areCaptionsEnabled && selectedTrack
				? tracks.find( ( track ) => track.id === activeIndex ) ?? toTextTrack( videoElement, selectedTrack )
				: null,
		},
		chapters: internal.timelineChapters ?? EMPTY,
		currentChapterIndex: internal.announcedChapterIndex ?? -1,
		qualityLevels: internal.qualityLevels,
		quality: internal.currentQuality === -1 ? 'auto' : internal.currentQuality,
		activeQuality: internal.activeQuality,
		error: toError( internal.error ),
		controlsVisible: internal.controlsVisible,
	}
}

const sameTrack = ( a: VideoPlayerTextTrack | null, b: VideoPlayerTextTrack | null ) =>
	a === b || ( !!a && !!b && a.id === b.id && a.label === b.label && a.language === b.language && a.kind === b.kind )

const sameCaptions = ( a: VideoPlayerCaptionsState, b: VideoPlayerCaptionsState ) =>
	a.enabled === b.enabled &&
	sameTrack( a.activeTrack, b.activeTrack ) &&
	a.tracks.length === b.tracks.length &&
	a.tracks.every( ( track, index ) => sameTrack( track, b.tracks[index] ) )

const sameError = ( a: VideoPlayerError | null, b: VideoPlayerError | null ) =>
	a === b || ( !!a && !!b && a.code === b.code && a.message === b.message )

/**
 * Returns a reader of the public state that keeps the previous object (and its nested objects) while nothing
 * public changed, so `useVideoPlayerState( ( s ) => s )` and `instance.state` stay referentially stable.
 */
export function createPublicStateReader ( getInternal: () => VideoPlayerStoreState ): () => Readonly<VideoPlayerState> {
	let lastInternal: VideoPlayerStoreState | null = null
	let last: VideoPlayerState | null = null

	return () => {
		const internal = getInternal()
		if ( last && internal === lastInternal ) return last
		lastInternal = internal

		const next = selectPublicState( internal )
		if ( !last ) return ( last = next )

		const previous = last
		if ( sameCaptions( previous.captions, next.captions ) ) next.captions = previous.captions
		if ( sameError( previous.error, next.error ) ) next.error = previous.error

		const keys = Object.keys( next ) as ( keyof VideoPlayerState )[]
		if ( keys.every( ( key ) => Object.is( previous[key], next[key] ) ) ) return previous
		return ( last = next )
	}
}

/**
 * Calls `listener( value, previous )` whenever `selector( state )` changes, compared with `isEqual`
 * (default `Object.is`). `subscribe` is a store-style subscription to every change. Returns the unsubscribe function.
 */
export function subscribeToState<T> (
	subscribe: ( onChange: () => void ) => () => void,
	getState: () => Readonly<VideoPlayerState>,
	selector: ( state: Readonly<VideoPlayerState> ) => T,
	listener: ( value: T, previous: T ) => void,
	isEqual: ( a: T, b: T ) => boolean = Object.is,
): () => void {
	let current = selector( getState() )

	return subscribe( () => {
		const next = selector( getState() )
		if ( isEqual( current, next ) ) return
		const previous = current
		current = next
		listener( next, previous )
	} )
}
