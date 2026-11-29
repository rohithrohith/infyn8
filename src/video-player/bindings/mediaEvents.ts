import type { StoreApi } from 'zustand/vanilla'
import type { Emitter } from '../../shared/events/emitter'
import type { Logger } from '../../shared/logger'
import type { VideoPlayerStoreState } from '../../types/video-player/player.types'
import type { VideoPlayerEventMap } from '../events'
import type { VideoPlayerInstance } from '../instance'
import { VIDEO_PLAYER_STATUS } from '../../store/videoPlayerStore'

export interface MediaEventBindingOptions {
	video: HTMLVideoElement
	container: HTMLElement
	store: StoreApi<VideoPlayerStoreState>
	emitter: Emitter<VideoPlayerEventMap, VideoPlayerInstance>
	logger: Logger
}

type PrefixedFullscreenDocument = Document & { webkitFullscreenElement?: Element | null }

const getFullscreenElement = (): Element | null =>
	document.fullscreenElement ?? ( document as PrefixedFullscreenDocument ).webkitFullscreenElement ?? null

const finiteOrZero = ( value: number ) => ( value && isFinite( value ) ? value : 0 )

// The end of the buffered range that contains the playhead, or `null` when the playhead is outside every range.
function getBufferedEnd ( video: HTMLVideoElement ): number | null {
	const ranges = video.buffered
	const time = video.currentTime

	for ( let i = 0; i < ranges.length; i++ ) {
		if ( ranges.start( i ) <= time && time <= ranges.end( i ) ) return ranges.end( i )
	}
	return null
}

/**
 * Attaches every native media listener the player relies on. Each handler updates the store first, then fires
 * the matching player event, so listeners always see up-to-date state. Returns a function that detaches them all.
 */
export function bindMediaEvents ( { video, container, store, emitter, logger }: MediaEventBindingOptions ): () => void {
	const controller = new AbortController()
	const { signal } = controller
	const { getState, setState } = store
	const actions = () => getState().actions

	const onVideo = <K extends keyof HTMLVideoElementEventMap>( type: K, handler: ( event: HTMLVideoElementEventMap[K] ) => void ) => {
		video.addEventListener( type, handler, { signal } )
	}

	// 'ready' fires once per source: on the first canplay after loadedmetadata. 'emptied' marks a new source.
	let hasMetadata = false
	let isReady = false

	onVideo( 'emptied', () => {
		hasMetadata = false
		isReady = false
	} )

	const syncBuffered = () => {
		let bufferedEnd: number | null = null
		try {
			bufferedEnd = getBufferedEnd( video )
		} catch ( err ) {
			logger.debug( 'Reading buffered TimeRanges failed', err )
		}
		if ( bufferedEnd === null ) return

		const { timelineContainerRef } = getState()
		const duration = finiteOrZero( video.duration )
		if ( timelineContainerRef && duration ) {
			timelineContainerRef.style.setProperty( '--infyn8-videoplayer-buffer-seconds', `${bufferedEnd}` )
			timelineContainerRef.style.setProperty( '--infyn8-videoplayer-buffer-ratio', `${bufferedEnd / duration}` )
		}
		setState( { buffered: bufferedEnd } )
	}

	onVideo( 'loadedmetadata', ( event ) => {
		const { loadDefaults, calculateDuration, setAttachmentDataLoading, setTimelineChapters, setTimelineEvents } = actions()
		loadDefaults()
		calculateDuration()
		syncBuffered()
		setAttachmentDataLoading( false )
		setTimelineChapters( getState()._timelineChapters )
		setTimelineEvents( getState()._timelineEvents )

		hasMetadata = true
		emitter.fire( 'loadedmetadata', { duration: getState().duration }, event )
	} )

	onVideo( 'canplay', ( event ) => {
		actions().setIsBuffering( false )
		setState( { videoPlayerStatus: VIDEO_PLAYER_STATUS.READY } )

		emitter.fire( 'canplay', undefined, event )

		if ( hasMetadata && !isReady ) {
			isReady = true
			emitter.fire( 'ready', undefined, event )
		}
	} )

	onVideo( 'play', ( event ) => {
		const { controlsContainerRef } = getState()
		const { setIsPaused, setShowReplayBtn } = actions()
		setIsPaused( false )
		controlsContainerRef?.classList.remove( 'paused' )
		setShowReplayBtn( false )
		setState( { videoPlayerStatus: VIDEO_PLAYER_STATUS.PLAYING, isPlaying: true } )

		emitter.fire( 'play', undefined, event )
	} )

	onVideo( 'playing', ( event ) => {
		actions().setIsBuffering( false )

		emitter.fire( 'playing', undefined, event )
	} )

	onVideo( 'pause', ( event ) => {
		const { controlsContainerRef } = getState()
		actions().setIsPaused( true )
		controlsContainerRef?.classList.add( 'paused' )
		setState( { videoPlayerStatus: VIDEO_PLAYER_STATUS.PAUSED, isPlaying: false } )

		emitter.fire( 'pause', undefined, event )
	} )

	onVideo( 'waiting', ( event ) => {
		const { setIsBuffering, setLoadingStatus } = actions()
		setIsBuffering( true )
		setLoadingStatus( true )

		emitter.fire( 'waiting', undefined, event )
	} )

	onVideo( 'seeking', ( event ) => {
		emitter.fire( 'seeking', { time: video.currentTime }, event )
	} )

	onVideo( 'seeked', ( event ) => {
		emitter.fire( 'seeked', { time: video.currentTime }, event )
	} )

	onVideo( 'timeupdate', ( event ) => {
		const { timelineContainerRef, duration, lastTime, maxTimeWatched } = getState()
		const currentTime = video.currentTime
		const safeDuration = finiteOrZero( duration ) || 1

		if ( timelineContainerRef ) {
			timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-seconds', `${currentTime}` )
			timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-percentage', `${( currentTime / safeDuration ) * 100}%` )
			timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-ratio', `${currentTime / safeDuration}` )
		}

		setState( {
			currentTime,
			lastTime: currentTime,
			...( currentTime > maxTimeWatched && { maxTimeWatched: currentTime } ),
			...( currentTime < lastTime && { triggeredEvents: new Set() } ),
		} )

		emitter.fire( 'timeupdate', { time: currentTime, duration: getState().duration }, event )
	} )

	onVideo( 'durationchange', ( event ) => {
		actions().calculateDuration()

		emitter.fire( 'durationchange', { duration: getState().duration }, event )
	} )

	onVideo( 'progress', ( event ) => {
		syncBuffered()

		emitter.fire( 'progress', { bufferedEnd: getState().buffered }, event )
	} )

	onVideo( 'volumechange', ( event ) => {
		setState( { volume: video.muted ? 0 : video.volume, isMuted: video.muted } )

		emitter.fire( 'volumechange', { volume: video.volume, muted: video.muted }, event )
	} )

	onVideo( 'ratechange', ( event ) => {
		setState( { playbackRate: video.playbackRate } )

		emitter.fire( 'ratechange', { rate: video.playbackRate }, event )
	} )

	onVideo( 'ended', ( event ) => {
		emitter.fire( 'ended', undefined, event )
	} )

	onVideo( 'error', ( event ) => {
		const { setError, setLoadingStatus } = actions()
		const mediaError = video.error
		logger.error( 'Media error', mediaError )
		setError( mediaError ?? true )
		setLoadingStatus( false )

		emitter.fire( 'error', {
			code: mediaError?.code ?? 'unknown',
			message: mediaError?.message ?? '',
			fatal: true,
			source: 'media',
		}, event )
	} )

	onVideo( 'enterpictureinpicture', ( event ) => {
		actions().setIsPiPActive( true )

		emitter.fire( 'pip:change', { active: true }, event )
	} )

	onVideo( 'leavepictureinpicture', ( event ) => {
		actions().setIsPiPActive( false )

		emitter.fire( 'pip:change', { active: false }, event )
	} )

	// `toggleFullScreen` requests fullscreen on the store's `fullscreenElement` when one is set, so that element
	// counts as ours too, and it is the one that gets the `fullscreen` class.
	const getFullscreenTarget = (): HTMLElement => getState().fullscreenElement || container
	const isOwnFullscreen = () => {
		const element = getFullscreenElement()
		return element !== null && ( element === getFullscreenTarget() || container.contains( element ) )
	}

	// Tracked locally so browsers that fire both the prefixed and unprefixed event are deduped.
	let isFullscreen = isOwnFullscreen()
	// The element the class was added to, so it is removed from the same one even if `fullscreenElement` changed since.
	let classTarget: HTMLElement | null = null

	const onFullscreenChange = ( event: Event ) => {
		const active = isOwnFullscreen()
		if ( active === isFullscreen ) return
		isFullscreen = active

		actions().setIsFullscreen( active )
		classTarget?.classList.remove( 'fullscreen' )
		classTarget = active ? getFullscreenTarget() : null
		classTarget?.classList.add( 'fullscreen' )

		emitter.fire( 'fullscreen:change', { active }, event )
	}

	document.addEventListener( 'fullscreenchange', onFullscreenChange, { signal } )
	document.addEventListener( 'webkitfullscreenchange', onFullscreenChange, { signal } )

	return () => controller.abort()
}
