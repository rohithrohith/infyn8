import type { StoreApi } from 'zustand/vanilla'
import type { Emitter } from '../../shared/events/emitter'
import type { Logger } from '../../shared/logger'
import type { VideoPlayerStoreState } from '../../types/video-player/player.types'
import type { VideoPlayerEventMap } from '../events'
import type { VideoPlayerInstance } from '../instance'
import { VIDEO_PLAYER_STATUS } from '../../store/videoPlayerStore'
import { isPseudoFullscreen, setPseudoFullscreen } from '../pseudoFullscreen'

interface MediaEventBindingOptions {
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
		setState( { isReady: false, hasStarted: false, isLive: false } )
		actions().setError( null )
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
			timelineContainerRef.style.setProperty( '--infyn8-internal-buffer-seconds', `${bufferedEnd}` )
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
			setState( { isReady: true } )
			emitter.fire( 'ready', undefined, event )
		}
	} )

	onVideo( 'play', ( event ) => {
		const { setIsPaused, setShowReplayBtn } = actions()
		setIsPaused( false )
		setShowReplayBtn( false )
		setState( { videoPlayerStatus: VIDEO_PLAYER_STATUS.PLAYING, isPlaying: true, hasStarted: true } )

		emitter.fire( 'play', undefined, event )
	} )

	onVideo( 'playing', ( event ) => {
		actions().setIsBuffering( false )

		emitter.fire( 'playing', undefined, event )
	} )

	onVideo( 'pause', ( event ) => {
		actions().setIsPaused( true )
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
		// The store's seek actions already stop at the furthest point watched; this undoes seeks the player didn't
		// start, e.g. from the PiP window, the native controls or media keys.
		const { options, maxTimeWatched } = getState()
		if ( options?.seekingforward === false && video.currentTime > maxTimeWatched ) video.currentTime = maxTimeWatched

		if ( !video.ended ) actions().setShowReplayBtn( false )
		emitter.fire( 'seeking', { time: video.currentTime }, event )
	} )

	onVideo( 'seeked', ( event ) => {
		emitter.fire( 'seeked', { time: video.currentTime }, event )
	} )

	onVideo( 'timeupdate', ( event ) => {
		const { timelineContainerRef, duration, lastTime, maxTimeWatched } = getState()
		const currentTime = video.currentTime
		const knownDuration = finiteOrZero( duration )

		if ( timelineContainerRef ) {
			timelineContainerRef.style.setProperty( '--infyn8-internal-progress-seconds', `${currentTime}` )
			timelineContainerRef.style.setProperty( '--infyn8-internal-progress-percentage', `${knownDuration ? ( currentTime / knownDuration ) * 100 : 0}%` )
		}

		setState( {
			currentTime,
			lastTime: currentTime,
			// Only playback raises it: a timeupdate can land mid-seek, before the `seeking` guard has run.
			...( currentTime > maxTimeWatched && !video.seeking && { maxTimeWatched: currentTime } ),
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
		// `volume` stays the real level while muted; `lastVolume` is what unmuting at 0 brings back.
		const { volume, muted } = video
		setState( volume > 0 ? { volume, isMuted: muted, lastVolume: volume } : { volume, isMuted: muted } )

		emitter.fire( 'volumechange', { volume: video.volume, muted: video.muted }, event )
	} )

	onVideo( 'ratechange', ( event ) => {
		setState( { playbackRate: video.playbackRate } )

		emitter.fire( 'ratechange', { rate: video.playbackRate }, event )
	} )

	onVideo( 'ended', ( event ) => {
		actions().setShowReplayBtn( true )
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
	// counts as ours too.
	const getFullscreenTarget = (): HTMLElement => getState().fullscreenElement || container
	const isOwnFullscreen = () => {
		const element = getFullscreenElement()
		return element !== null && ( element === getFullscreenTarget() || container.contains( element ) )
	}

	// Tracked locally so browsers that fire both the prefixed and unprefixed event are deduped.
	let isFullscreen = isOwnFullscreen()

	const onFullscreenChange = ( event: Event ) => {
		const active = isOwnFullscreen()
		if ( active === isFullscreen ) return
		isFullscreen = active

		actions().setIsFullscreen( active )

		emitter.fire( 'fullscreen:change', { active }, event )
	}

	document.addEventListener( 'fullscreenchange', onFullscreenChange, { signal } )
	document.addEventListener( 'webkitfullscreenchange', onFullscreenChange, { signal } )

	return () => {
		controller.abort()
		// Pseudo-fullscreen has no browser UI to leave it, so unmounting must, or the page stays unscrollable.
		const target = getFullscreenTarget()
		if ( isPseudoFullscreen( target ) ) setPseudoFullscreen( target, false )
	}
}
