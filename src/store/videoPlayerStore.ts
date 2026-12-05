import { createStore } from 'zustand/vanilla'
import type { VideoPlayerStoreState, VideoPlayerSyncedProps, TimelineEvent, TimelineChapter, TrackProps, TranscriptCue, NormalizedTrackState } from '../types/video-player/player.types'
import { createIcons } from '../constants/icons'
import { CHAPTER_RESTART_THRESHOLD, EMPTY_ARRAY, FRAME_DURATION, SEEK_FLASH_DISPLAY_MS } from '../constants/defaults'
import { _normalizeTimelineChapters, _normalizeTimelineEvents, _resolveChapterPlayableState, captionSettingsToCssVarsMap, formatDuration, getClientX, stripCueMarkup } from '../utilities/video-player/helpers'
import { getPlayerConfig, type ResolvedPlayerConfig } from '../core/playerConfig'
import { mergeClasses } from '../utilities/mergers'
import { DEFAULT_STRINGS, mergeStrings } from '../video-player/strings'
import { isStructurallyEqual } from '../shared/utils/equal'
import { isTouchDevice } from '../core/useIsTouchDevice'
import { isPseudoFullscreen, setPseudoFullscreen } from '../video-player/pseudoFullscreen'
import { resolveKeyboardOptions } from '../video-player/keyboard/resolve'
import { detectPlatform } from '../video-player/keyboard/binding'
import { handleKeyboardEvent } from '../video-player/keyboard/dispatcher'
import { INTERACTION_AREA_ATTRIBUTE } from '../video-player/keyboard/guard'
import { createLogger, type LoggerOptions } from '../shared/logger'
import { createEmitter } from '../shared/events/emitter'
import type { VideoPlayerEventMap } from '../video-player/events'
import type { VideoPlayerInstance } from '../video-player/instance'
import { createVideoPlayerInstance } from '../video-player/internal/createInstance'
import { createPublicStateReader } from '../video-player/state'
import { DEFAULT_SEEK_RESOLVERS, forwardSeekRestriction, resolveSeekTarget, type SeekRequest, type SeekResolution } from '../video-player/seekResolvers'
import { attachHls } from '../video-player/hls/attachHls'
import { findLayoutProblems, layerLayouts } from '../video-player/layout'
import { layerComponents } from '../video-player/components'
// loadingStatus is a boolean now

export const VIDEO_PLAYER_STATUS = {
	ERROR: 'error',
	LOADING: 'loading',
	READY: 'ready',
	ENDED: 'ended',
	BUFFERING: 'buffering',
	PLAYING: 'playing',
	PAUSED: 'paused',
} as const

// Vendor-prefixed fullscreen APIs that are missing from lib.dom.
type PrefixedFullscreenElement = HTMLElement & {
	webkitRequestFullscreen?: () => void
	msRequestFullscreen?: () => void
}
type PrefixedFullscreenDocument = Document & {
	webkitFullscreenElement?: Element | null
	webkitExitFullscreen?: () => void
	msExitFullscreen?: () => void
}
// Text tracks can't be removed once added, so each loader reuses one track per video and swaps its cues.
const _resetLoaderTrack = ( video: HTMLVideoElement, kind: TextTrackKind, label: string ): TextTrack => {
	const track = Array.from( video.textTracks ).find( ( t ) => t.kind === kind && t.label === label )
		?? video.addTextTrack( kind, label, 'en' )
	// `cues` is null while a track is disabled, so un-hide it before clearing.
	track.mode = 'hidden'
	Array.from( track.cues ?? [] ).forEach( ( cue ) => track.removeCue( cue ) )
	return track
}

// `lock()` is not implemented everywhere (e.g. iOS Safari), so it is treated as optional.
type LockableScreenOrientation = ScreenOrientation & {
	lock?: ( orientation: 'landscape' ) => Promise<void>
}

// The payload shape for 'captions:change'; `id` is the track's index in `video.textTracks`.
const toTrackState = ( videoElement: HTMLVideoElement, track: TrackProps | TextTrack | null ): NormalizedTrackState | null => {
	if ( !track ) return null
	return {
		id: Array.from( videoElement.textTracks ).indexOf( track ),
		label: track.label,
		language: track.language,
		kind: track.kind,
		mode: track.mode,
	}
}

const normalizeEvents = ( events: TimelineEvent[] = [] ) => {
	if ( !Array.isArray( events ) ) return []
	return events
		.sort( ( e1, e2 ) => e1.startTime - e2.startTime )
		.map( ( event, index ) => ( {
			...event,
			id: String( event.id ?? index ),
			eventIndex: index,
			data: event.data || {},
			startTime: typeof event.startTime === 'number' ? event.startTime : 0,
			title: event.title ?? `Event ${index + 1}`,
			displayLabel: event.displayLabel,
			description: event.description,
			type: event.type,
		} ) )
}


const getButtons = ( event: MouseEvent | TouchEvent ) => {
	return 'buttons' in event && typeof event.buttons === 'number' ? event.buttons : 1
}

const getSafePosition = ( time: number, duration: number ) => {
	if ( !duration || duration <= 0 ) return 0
	return Math.min( 100, Math.max( 0, ( time / duration ) * 100 ) )
}

type GetVideoPlayerState = () => VideoPlayerStoreState
type SetVideoPlayerState = ( partial: Partial<VideoPlayerStoreState> ) => void

// Shared by handlePointerEnter, handlePointerLeave, handleInteractionAreaTap, and
// handleControlsFocus - all need to cancel whatever auto-hide timer is already
// pending before deciding what happens next.
function clearControlsAutoHideTimer ( get: GetVideoPlayerState, set: SetVideoPlayerState ) {
	const { controlsVisibilityTimeoutId } = get()
	if ( controlsVisibilityTimeoutId ) {
		window.clearTimeout( controlsVisibilityTimeoutId )
		set( { controlsVisibilityTimeoutId: null } )
	}
}

// Keyboard focus on a control keeps the controls up. A click focuses too, so only
// :focus-visible counts - and never the video area, which takes focus on click
// and turns :focus-visible after a key press on it.
function hasKeyboardFocusInControls ( get: GetVideoPlayerState ): boolean {
	const { controlsContainerRef } = get()
	const focused = controlsContainerRef?.ownerDocument.activeElement
	return !!controlsContainerRef && !!focused && controlsContainerRef.contains( focused )
		&& !focused.closest( `[${INTERACTION_AREA_ATTRIBUTE}]` ) && focused.matches( ':focus-visible' )
}

// Shared by the same handlers - arms the `controlsHideDelay` timer that hides
// the controls again. While a popper (settings/chapters menu, etc.) is open, the
// viewer is seeking, or a control has keyboard focus, it waits another delay
// instead. A delay of 0 never hides them.
function armControlsAutoHideTimer ( get: GetVideoPlayerState, set: SetVideoPlayerState ) {
	const { controlsHideDelay } = get()
	if ( controlsHideDelay <= 0 ) return

	const timeoutId = window.setTimeout( () => {
		set( { controlsVisibilityTimeoutId: null } )

		const { openPopperCount, isSeeking, draggingTime } = get()
		if ( openPopperCount > 0 || isSeeking || draggingTime !== null || hasKeyboardFocusInControls( get ) ) {
			armControlsAutoHideTimer( get, set )
			return
		}

		set( { controlsVisible: false } )
	}, controlsHideDelay )

	set( { controlsVisibilityTimeoutId: timeoutId } )
}

/** `cast` seeds the store, so a player's `cast` prop applies before any child effect runs (e.g. loading the Cast SDK). */
export const createVideoPlayerStore = ( initial: { cast?: boolean } = {} ) => {
	// Not store state - the latest `logger` prop, read live by the instance logger on every call.
	let loggerOptions: LoggerOptions | undefined
	const logger = createLogger( () => loggerOptions ?? {}, 'video-player' )
	const hlsLogger = logger.child( 'hls' )
	// Not store state - detaches the current source's hls.js instance, or discards one still loading.
	let detachHls: ( () => void ) | null = null
	// Not store state - the source retry() reloads, and the pending resume of the last retry.
	let currentSrc: string | null = null
	let resumeAfterRetry: AbortController | null = null
	const keyboardLogger = logger.child( 'keyboard' )
	const fullscreenLogger = logger.child( 'fullscreen' )
	const pipLogger = logger.child( 'pip' )
	const seekLogger = logger.child( 'seek' )
	const layoutLogger = logger.child( 'layout' )
	// Not store state - layout problems already logged, so re-syncing props doesn't repeat them.
	const reportedLayoutProblems = new Set<string>()

	// Not store state - one emitter per instance. `instance` is assigned below, before anything can fire.
	const emitter = createEmitter<VideoPlayerEventMap, VideoPlayerInstance>( { getPlayer: () => instance, logger } )

	// Not store state - this instance's seeking policies, applied in order by every seek action before 'before:seek' fires.
	const seekResolvers = [...DEFAULT_SEEK_RESOLVERS]
	const resolveSeek = ( request: SeekRequest ): SeekResolution => resolveSeekTarget( seekResolvers, request, store.getState(), seekLogger )

	// Initial state only; afterwards VideoPlayer applies the live config through syncProps.
	const playerConfig = getPlayerConfig()
	// Not store state - the last syncProps input, so the keyboard is re-resolved only when it changes and reset can re-apply it.
	let syncedInput: { config: ResolvedPlayerConfig, props: VideoPlayerSyncedProps } | null = null

	// Not store state - a plain closure ref so syncTranscriptTrack can remove the exact
	// listener it previously attached, not a same-named-but-different closure.
	let transcriptCueChangeCleanup: ( () => void ) | null = null
	let chapterCueChangeCleanup: ( () => void ) | null = null
	let eventHighlightTimeoutId: number | null = null

	// Fires 'captions:change' only when the enabled state or the selected track actually changed.
	const fireCaptionsChange = (
		videoElement: HTMLVideoElement,
		previous: { enabled: boolean, track: TrackProps | TextTrack | null },
		next: { enabled: boolean, track: TrackProps | TextTrack | null },
	) => {
		if ( previous.enabled === next.enabled && ( !next.enabled || previous.track === next.track ) ) return
		emitter.fire( 'captions:change', { enabled: next.enabled, track: next.enabled ? toTrackState( videoElement, next.track ) : null } )
	}

	const store = createStore<VideoPlayerStoreState>( ( set, get ) => ( {

		// Interval vars
		_timelineEvents: [],
		_timelineChapters: [],

		// Refs
		videoElement: null,
		timelineContainerRef: null,
		controlsContainerRef: null,
		videoContainerRef: null,
		videoWrapperRef: null,
		fullscreenElement: null,

		// Hsl
		hlsInstance: null,
		qualityLevels: [],
		currentQuality: -1,
		activeQuality: -1,

		// States
		videoPlayerStatus: VIDEO_PLAYER_STATUS.LOADING,
		isEditingCaptionStyles: false,
		attachmentDataLoading: false,
		isInFullscreenMode: false,
		areCaptionsEnabled: false,
		isEditModeActive: false,
		showReplayBtn: false,
		loadingStatus: true,
		isPiPActive: false,
		isBuffering: true,
		isSeeking: false,
		wasPaused: false,
		isPlaying: false,
		isPaused: true,
		controls: true,
		error: null,
		isReady: false,
		hasStarted: false,
		isMuted: false,

		// Data (internal)
		mousePositionOnTimeline: { globalX: 0, timelinePercent: 0 },
		controlsVisible: false,
		controlsVisibilityTimeoutId: null,
		seekFlash: null,
		seekFlashTimeoutId: null,
		isShortcutsOverlayOpen: false,
		openPopperCount: 0,
		triggeredEvents: new Set(),
		draggingEventId: null,
		draggingTime: null,
		editableEvents: [],
		maxTimeWatched: 0,
		videoProgress: 0,
		videoDuration: 0,
		currentTime: 0,
		lastTime: 0,
		duration: 0,
		buffered: 0,
		timelinePointerMetadata: {
			time: 0,
			formattedTime: '00:00',
			percent: 0, // 0-1
			positionX: 0
		},
		captionCssVars: {},
		highlightedEventId: null,
		captionStyles: {
			// The menus show each style by its value, in the player's strings; these labels are the English defaults.
			fontFamily: { label: DEFAULT_STRINGS.fontSansSerif, value: "sans-serif" },
			fontSize: { label: "100%", value: "100%" },
			color: { label: DEFAULT_STRINGS.colorWhite, value: "#ffffff" },
			bgColor: { label: DEFAULT_STRINGS.colorBlack, value: "#000000" },
			bgOpacity: { label: "75%", value: 0.75 },
			captionOpacity: { label: "100%", value: 1 },
		},

		// Data (video state)
		timeDisplayType: "normal",
		playbackRate: 1,
		volume: 1,
		lastVolume: 1,

		// Timeline Custom Data (Custom UX improvements Data)
		currentChapterIndex: 0,
		announcedChapterIndex: null,
		timelineChapters: [],
		events: [],
		tracks: [],
		activeTrack: null,
		selectedTrack: null,
		transcriptCues: [],
		currentTranscriptCueIndex: -1,

		// User preferenced configs
		defaults: playerConfig.defaults,
		options: playerConfig.options,
		editOptions: playerConfig.editOptions,
		keyboard: resolveKeyboardOptions( [playerConfig.keyboard], logger ),
		seekStep: playerConfig.seekStep,
		controlsHideDelay: playerConfig.controlsHideDelay,
		castEnabled: initial.cast ?? playerConfig.cast,
		previewConfig: null,
		layout: playerConfig.layout,
		editModePossible: false,
		playbackRateOptions: playerConfig.playbackRateOptions,

		// Defaults, user values mergables
		classes: playerConfig.classes,
		icons: createIcons( playerConfig.classes.icon, playerConfig.icons ),
		strings: playerConfig.strings,
		components: playerConfig.components,

		actions: {

			// HLS: the one place a source is attached; see attachHls for the native / lazy hls.js split.
			initHls: ( videoElement, src ) => {
				get().actions.destroyHls()
				currentSrc = src

				detachHls = attachHls( {
					video: videoElement,
					src,
					logger: hlsLogger,
					onInstance: ( hls ) => set( { hlsInstance: hls } ),
					onLevels: ( levels ) => {
						set( { qualityLevels: levels } )
						emitter.fire( 'quality:levels', { levels } )
					},
					onLevelSwitched: ( level, auto ) => {
						set( { activeQuality: level } )
						if ( auto ) emitter.fire( 'quality:change', { level: 'auto' } )
					},
					onError: ( data ) => emitter.fire( 'error', {
						code: data.details,
						message: data.error?.message ?? data.details,
						fatal: data.fatal,
						source: 'hls',
					} ),
					onFatalError: () => get().actions.destroyHls(),
				} )
			},

			retry: () => {
				const { videoElement, currentTime, actions } = get()
				if ( !videoElement || currentSrc === null ) return

				resumeAfterRetry?.abort()
				const controller = new AbortController()
				resumeAfterRetry = controller
				// After loadDefaults (bound earlier on the same event), so the resume point wins over `defaults.start`.
				if ( currentTime > 0 ) videoElement.addEventListener( 'loadedmetadata', () => {
					videoElement.currentTime = currentTime
					controller.abort()
				}, { signal: controller.signal } )

				actions.initHls( videoElement, currentSrc )
			},

			setQuality: ( qualityIndex: number ) => {
				const { hlsInstance } = get()
				if ( hlsInstance ) {
					// Setting to -1 enables ABR (Auto Bitrate Switching)
					// Setting to 0+ locks to a specific quality level
					hlsInstance.currentLevel = qualityIndex
					set( { currentQuality: qualityIndex } )
					emitter.fire( 'quality:change', { level: qualityIndex === -1 ? 'auto' : qualityIndex } )
				}
			},

			destroyHls: () => {
				detachHls?.()
				detachHls = null
				set( { hlsInstance: null, qualityLevels: [], currentQuality: -1, activeQuality: -1 } )
			},

			// Ref setters
			setVideoPlayerRef: ( videoElement ) => { set( { videoElement } ) },
			setTimelineContainerRef: ( element ) => set( { timelineContainerRef: element } ),
			setControlsContainerRef: ( element ) => set( { controlsContainerRef: element } ),
			setVideoContainerRef: ( element ) => set( { videoContainerRef: element } ),
			setFullscreenElement: ( element ) => set( { fullscreenElement: element } ),

			// Popper visibility tracking - shared across every popper (Settings, chapters,
			// both overflow "more" menus) so the auto-hide-controls timer only sees
			// no popper open once the *last* open popper closes, not whenever any
			// one of them does.
			registerPopperOpen: () => set( state => ( { openPopperCount: state.openPopperCount + 1 } ) ),
			registerPopperClose: () => set( state => ( { openPopperCount: Math.max( 0, state.openPopperCount - 1 ) } ) ),

			clearTimers: () => {
				const { controlsVisibilityTimeoutId, seekFlashTimeoutId } = get()
				if ( controlsVisibilityTimeoutId ) window.clearTimeout( controlsVisibilityTimeoutId )
				if ( seekFlashTimeoutId ) window.clearTimeout( seekFlashTimeoutId )
				set( { controlsVisibilityTimeoutId: null, seekFlashTimeoutId: null } )
			},

			// Built-ins <- configurePlayer() <- props. Every value is recomputed, so a removed prop falls back to the config.
			syncProps: ( config, props ) => {
				const previous = syncedInput
				syncedInput = { config, props }

				// Before the keyboard is resolved, so binding errors and conflicts use this player's logger options.
				loggerOptions = props.logger
				const keyboardChanged = !previous || previous.config.keyboard !== config.keyboard || previous.props.keyboard !== props.keyboard

				const { chapters, events } = props.timelineData ?? {}
				const preview = { ...config.preview, ...props.preview }
				const classes = mergeClasses( config.classes, props.classes )
				const layout = layerLayouts( config.layout, props.layout )
				for ( const problem of findLayoutProblems( layout ) ) {
					if ( reportedLayoutProblems.has( problem ) ) continue
					reportedLayoutProblems.add( problem )
					layoutLogger.warn( problem )
				}
				const next: Partial<VideoPlayerStoreState> = {
					classes,
					strings: mergeStrings( config.strings, props.strings ),
					components: layerComponents( config.components, props.components ),
					options: { ...config.options, ...props.options },
					editOptions: { ...config.editOptions, ...props.editOptions },
					defaults: { ...config.defaults, ...props.defaults },
					seekStep: props.seekStep ?? config.seekStep,
					controlsHideDelay: props.controlsHideDelay ?? config.controlsHideDelay,
					castEnabled: props.cast ?? config.cast,
					previewConfig: Object.keys( preview ).length ? preview : null,
					layout,
					playbackRateOptions: config.playbackRateOptions,
					_timelineChapters: Array.isArray( chapters ) ? chapters : EMPTY_ARRAY,
					_timelineEvents: Array.isArray( events ) ? events : EMPTY_ARRAY,
				}
				if ( keyboardChanged ) next.keyboard = resolveKeyboardOptions( [config.keyboard, props.keyboard], logger )

				// Equal values keep their old reference, so their subscribers don't re-render.
				const state = get()
				// Elements only compare by identity, so rebuild only when an icon input changed.
				const iconsChanged = previous
					? previous.config.icons !== config.icons || previous.props.icons !== props.icons
					: config.icons !== playerConfig.icons || props.icons !== undefined
				if ( iconsChanged || classes.icon !== state.classes.icon ) next.icons = createIcons( classes.icon, config.icons, props.icons )
				set( Object.fromEntries( Object.entries( next ).filter( ( [key, value] ) => !isStructurallyEqual( state[key as keyof VideoPlayerStoreState], value ) ) ) )
			},

			// State Setters
			setLoadingStatus: ( value ) => set( { loadingStatus: value } ),
			setIsFullscreen: ( value ) => set( { isInFullscreenMode: value } ),
			setIsSubtitleEnabled: ( value ) => set( { areCaptionsEnabled: value } ),
			setIsSeeking: ( value ) => set( { isSeeking: value } ),
			setControls: ( value ) => set( { controls: value } ),
			setAttachmentDataLoading: ( value ) => set( { attachmentDataLoading: value } ),
			setIsPaused: ( value ) => set( { isPaused: value } ),
			setIsPiPActive: ( value ) => set( { isPiPActive: value } ),
			setIsEditModeActive: ( value ) => set( { isEditModeActive: value } ),
			setWasPaused: ( value ) => set( { wasPaused: value } ),

			setError: ( value ) => {
				const { videoPlayerStatus } = get()
				set( { error: value, videoPlayerStatus: value ? VIDEO_PLAYER_STATUS.ERROR : videoPlayerStatus } )
			},

			setIsBuffering: ( value ) => {
				const { isPaused } = get()
				set( {
					isBuffering: value,
					videoPlayerStatus: value ? VIDEO_PLAYER_STATUS.BUFFERING : isPaused ? VIDEO_PLAYER_STATUS.PAUSED : VIDEO_PLAYER_STATUS.PLAYING,
				} )
			},

			setShowReplayBtn: ( value ) => {
				const { videoPlayerStatus } = get()
				set( { showReplayBtn: value, videoPlayerStatus: value ? VIDEO_PLAYER_STATUS.ENDED : videoPlayerStatus } )
			},

			// Data setters
			setMaxTimeWatched: ( value ) => set( { maxTimeWatched: value } ),
			setDraggingEventId: ( id ) => set( { draggingEventId: id } ),
			setDraggingTime: ( time ) => set( { draggingTime: time } ),
			updateEditableEvents: ( events ) => {
				set( { editableEvents: normalizeEvents( events ), triggeredEvents: new Set() } )
			},
			updateEventList: ( nextEvents ) => {
				const normalized = normalizeEvents( nextEvents )
				set( {
					editableEvents: normalized,
					timelineEvents: normalized.map( ( event ) => ( { ...event } ) ),
				} )
				emitter.fire( 'timeline:events-change', { events: normalized.map( ( event ) => ( { ...event } ) ) } )
			},
			loadDefaults: () => {
				const { videoElement, defaults } = get()
				if ( !videoElement ) return
				const volume = defaults?.volume ?? 1
				videoElement.volume = volume
				videoElement.muted = volume === 0
				set( { lastVolume: volume } )
				// The start point counts as watched, so the forward seek restriction doesn't undo it.
				if ( defaults?.start ) {
					set( { maxTimeWatched: Math.max( get().maxTimeWatched, defaults.start ) } )
					videoElement.currentTime = defaults?.start || 0
				} else if ( typeof defaults?.start_percent === 'number' ) {
					let startTime = ( ( defaults?.start_percent ?? 0 ) / 100 ) * videoElement.duration
					if ( defaults?.start_percent === 100 ) {
						startTime -= 10
						startTime = startTime < 0 ? 0 : startTime
					}
					set( { maxTimeWatched: Math.max( get().maxTimeWatched, startTime ) } )
					videoElement.currentTime = startTime
				}
			},

			setTimelineEvents: ( events ) => {
				const { attachmentDataLoading } = get()
				if ( !attachmentDataLoading ) {
					const normalizedEvents = _normalizeTimelineEvents( events )
					set( { timelineEvents: normalizedEvents } )
				}
			},

			setTimelineChapters: ( chapters: TimelineChapter[] ) => {
				const { attachmentDataLoading } = get()
				if ( chapters.length > 0 )
					if ( !attachmentDataLoading ) {
						const normalizedChapters = _normalizeTimelineChapters( chapters, get().videoDuration )
						set( { timelineChapters: normalizedChapters } )
					}
			},

			loadChaptersFromArray: ( customChapters ) => {

				const { videoElement, actions, videoDuration, duration } = get()
				if ( !videoElement ) return

				const currentDuration = videoDuration || duration || videoElement.duration

				const nativeTrack = _resetLoaderTrack( videoElement, 'chapters', 'LoadedChapters' )

				const formattedChapters: TimelineChapter[] = []

				customChapters.forEach( ( ch, index ) => {
					const cueId = `${index + 1}`

					// Create the native cue entity
					const cue = new VTTCue( ch.startTime, ch.endTime, ch.title )
					cue.id = cueId

					// Add the cue directly to the native HTML5 track line
					nativeTrack.addCue( cue )

					// Keep a copy formatted for your internal UI state tracking
					formattedChapters.push( {
						...ch,
						id: cueId,
					} )
				} )

				if ( formattedChapters.length > 0 ) {
					set( {
						timelineChapters: _normalizeTimelineChapters( formattedChapters, currentDuration )
					} )
				}

				actions.eventHandlers.syncVideoTracks()
			},

			loadTimelineEvents: ( customEvents: TimelineEvent[] ) => {
				const { videoElement, actions, videoDuration, duration } = get()
				if ( !videoElement ) return

				// const currentDuration = videoDuration || duration || videoElement.duration

				const nativeTrack = _resetLoaderTrack( videoElement, 'metadata', 'TimelineEventsTrack' )

				const formattedEvents: TimelineEvent[] = []

				customEvents.forEach( ( evt, index ) => {
					const cueId = evt.id || `event-${index + 1}`

					const cue = new VTTCue( evt.startTime, evt.endTime, JSON.stringify( evt ) )

					cue.id = cueId

					cue.onenter = () => {
						emitter.fire( 'timeline:event', { event: evt } )
					}

					// cue.onexit = () => {
					// 	const currentActions = get().actions
					// 	if ( currentActions?.eventHandlers?.onTimelineEventExit ) {
					// 		currentActions.eventHandlers.onTimelineEventExit( evt )
					// 	}
					// }

					nativeTrack.addCue( cue )

					formattedEvents.push( {
						...evt,
						id: cueId,
					} )
				} )

				if ( formattedEvents.length > 0 ) {
					set( {
						timelineEvents: _normalizeTimelineEvents( formattedEvents ),
					} )
				}

				actions.eventHandlers.syncVideoTracks()
			},

			setTracks: ( tracks ) => {
				set( { tracks: tracks } )
			},

			setCaptionStyles: ( updates ) => {
				const { captionStyles, captionCssVars } = get()
				const newValues = { ...captionStyles } as any
				const cssVars = { ...captionCssVars }

				for ( const key in updates ) {
					if ( !Object.hasOwn( updates, key ) ) continue

					const k = key as keyof typeof captionSettingsToCssVarsMap

					const propertySetter = captionSettingsToCssVarsMap[k]

					cssVars[propertySetter] = String( updates[k]?.value )
					newValues[k] = updates[k]
				}

				// Rendered as inline custom properties on this player's root, so each player keeps its own caption style.
				set( { captionStyles: newValues, captionCssVars: cssVars } )
			},

			// VideoPlayer controls
			calculateDuration: () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				set( { duration: videoElement.duration && isFinite( videoElement.duration ) ? videoElement.duration : 0, videoDuration: videoElement.duration && isFinite( videoElement.duration ) ? videoElement.duration : 0 } )
			},
			// Muting leaves the volume alone; a volume of 0 counts as muted.
			toggleMute: () => {
				const { videoElement, lastVolume } = get()
				if ( !videoElement ) return
				if ( videoElement.muted || videoElement.volume === 0 ) {
					// Unmuting at 0 would stay silent, so it brings back the last audible volume.
					if ( videoElement.volume === 0 ) videoElement.volume = lastVolume > 0 ? lastVolume : 0.5
					videoElement.muted = false
				} else {
					videoElement.muted = true
				}
				set( { volume: videoElement.volume, isMuted: videoElement.muted } )
			},
			setMuted: ( muted ) => {
				const { videoElement, actions } = get()
				if ( !videoElement ) return
				if ( ( videoElement.muted || videoElement.volume === 0 ) !== muted ) actions.toggleMute()
			},
			stepVolume: ( delta ) => {
				const { videoElement, volume, actions } = get()
				const current = videoElement?.volume ?? volume
				actions.setVolume( Math.min( 1, Math.max( 0, Math.round( ( current + delta ) * 100 ) / 100 ) ) )
			},
			setVolume: ( value ) => {
				const { videoElement } = get()
				if ( videoElement ) {
					videoElement.volume = value
					videoElement.muted = value === 0
				}
				set( value > 0 ? { volume: value, isMuted: false, lastVolume: value } : { volume: value, isMuted: true } )
			},
			togglePlay: async () => {
				const { videoElement, actions } = get()
				if ( !videoElement ) return
				if ( videoElement.paused ) await actions.play()
				else await actions.pause()
			},
			play: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				if ( emitter.fire( 'before:play' ).defaultPrevented ) return
				try {
					await videoElement.play()
				} catch ( err ) {
					logger.debug( 'play() was interrupted or rejected', err )
				}
			},
			pause: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				if ( emitter.fire( 'before:pause' ).defaultPrevented ) return
				try {
					await videoElement.pause()
				} catch ( err ) {
					logger.debug( 'pause() failed', err )
				}
			},
			speedUp: () => {
				const { playbackRate, playbackRateOptions = [], actions } = get()
				const next = [...playbackRateOptions].sort( ( a, b ) => a - b ).find( ( rate ) => rate > playbackRate )
				if ( next !== undefined ) actions.setPlaybackRate( next )
			},
			speedDown: () => {
				const { playbackRate, playbackRateOptions = [], actions } = get()
				const previous = [...playbackRateOptions].sort( ( a, b ) => b - a ).find( ( rate ) => rate < playbackRate )
				if ( previous !== undefined ) actions.setPlaybackRate( previous )
			},
			setPlaybackRate: ( value: number ) => {
				const { videoElement } = get()
				if ( videoElement ) {
					if ( emitter.fire( 'before:ratechange', { from: videoElement.playbackRate, to: value } ).defaultPrevented ) return
					videoElement.playbackRate = value
					set( { playbackRate: value } )
				}
			},
			toggleTimeDisplayType: () => {
				set( { timeDisplayType: get().timeDisplayType === 'inverted' ? 'normal' : 'inverted' } )
			},
			setSeeking: ( seeking ) => {
				set( { isSeeking: seeking } )
			},

			seekPlayback: async ( event, source = 'timeline' ) => {
				const { videoElement, timelineContainerRef, wasPaused, actions, isSeeking, controlsContainerRef } = get()

				if ( !timelineContainerRef || !videoElement || !controlsContainerRef ) return

				const boundary = timelineContainerRef.getBoundingClientRect()

				const clientX = getClientX( event )

				let percent = Math.min( Math.max( 0, clientX - boundary.x ), boundary.width ) / boundary.width

				if ( isSeeking ) {

					const targetTime = percent * videoElement.duration

					const from = videoElement.currentTime
					const { to: guardedTargetTime, resolvedBy } = resolveSeek( { from, to: targetTime, source } )

					if ( emitter.fire( 'before:seek', { from, to: guardedTargetTime, requestedTo: targetTime, source } ).defaultPrevented ) return

					let currentVideoPausedState = videoElement.paused
					let storedVideoPausedState = wasPaused

					try {
						if ( !currentVideoPausedState ) {
							await actions.pause()
							storedVideoPausedState = true
						}
					} catch ( err ) {
						logger.debug( 'Pausing for scrub failed', err )
					}

					if ( resolvedBy === forwardSeekRestriction.name ) {
						videoElement.currentTime = guardedTargetTime
						timelineContainerRef.style.setProperty( '--infyn8-internal-progress-seconds', `${guardedTargetTime}` )
						timelineContainerRef.style.setProperty( '--infyn8-internal-progress-percentage', `${( guardedTargetTime / videoElement.duration ) * 100}%` )
						percent = ( guardedTargetTime / videoElement.duration ) * 100
						set( {
							mousePositionOnTimeline: {
								globalX: clientX,
								timelinePercent: percent
							}
						} )

					} else {
						set( {
							mousePositionOnTimeline: {
								globalX: clientX,
								timelinePercent: percent
							}
						} )
						videoElement.currentTime = guardedTargetTime
						timelineContainerRef.style.setProperty( '--infyn8-internal-progress-seconds', `${guardedTargetTime}` )
						timelineContainerRef.style.setProperty( '--infyn8-internal-progress-percentage', `${( guardedTargetTime / videoElement.duration ) * 100}%` )
						actions.updateTimelineCssVars()
					}
					set( { wasPaused: storedVideoPausedState } )
				} else {
					actions.updateTimelineCssVars()
				}

			},

			endSeeking: async () => {
				const { actions, wasPaused, isSeeking } = get()
				if ( isSeeking ) {
					logger.debug( 'Ending scrubbing' )

					actions.setSeeking( false )
					if ( wasPaused ) {
						set( { wasPaused: false } )
						await actions.play()
					}
				}

			},
			seekPlusTen: ( multiplier = 1, source = 'api' ) => {
				const { videoElement, seekStep, options } = get()
				if ( options?.seeking === false || options?.forward === false ) return 0
				if ( !videoElement ) return 0
				const previousTime = videoElement.currentTime
				const newTime = previousTime + seekStep * multiplier
				const clampedTime = newTime >= videoElement.duration ? Math.max( 0, videoElement.duration - 2 ) : newTime
				const { to: guardedTime } = resolveSeek( { from: previousTime, to: clampedTime, source } )
				if ( emitter.fire( 'before:seek', { from: previousTime, to: guardedTime, requestedTo: clampedTime, source } ).defaultPrevented ) return 0
				videoElement.currentTime = guardedTime
				return Math.abs( guardedTime - previousTime )
			},
			seekMinusTen: ( multiplier = 1, source = 'api' ) => {
				const { videoElement, seekStep, options } = get()
				if ( options?.seeking === false || options?.backward === false ) return 0
				if ( !videoElement ) return 0
				const previousTime = videoElement.currentTime
				const newTime = previousTime - seekStep * multiplier
				const clampedTime = newTime <= 0 ? 0 : newTime
				const { to: guardedTime } = resolveSeek( { from: previousTime, to: clampedTime, source } )
				if ( emitter.fire( 'before:seek', { from: previousTime, to: guardedTime, requestedTo: clampedTime, source } ).defaultPrevented ) return 0
				videoElement.currentTime = guardedTime
				return Math.abs( guardedTime - previousTime )
			},
			triggerSeekFlash: ( side, amount ) => {
				const { seekFlashTimeoutId } = get()
				if ( seekFlashTimeoutId ) window.clearTimeout( seekFlashTimeoutId )

				const timeoutId = window.setTimeout( () => {
					set( { seekFlash: null, seekFlashTimeoutId: null } )
				}, SEEK_FLASH_DISPLAY_MS )

				set( { seekFlash: { side, amount }, seekFlashTimeoutId: timeoutId } )
			},
			// `isInFullscreenMode` is set by the fullscreenchange binding, not here, except for pseudo-fullscreen,
			// which has no native event.
			toggleFullScreen: async () => {
				const { fullscreenElement, videoContainerRef } = get()
				const container: PrefixedFullscreenElement | null = fullscreenElement || videoContainerRef
				if ( !container ) return
				const doc: PrefixedFullscreenDocument = document
				const pseudo = isPseudoFullscreen( container )
				const enter = !pseudo && !( doc.fullscreenElement ?? doc.webkitFullscreenElement )
				if ( emitter.fire( 'before:fullscreen', { enter } ).defaultPrevented ) return
				if ( enter ) {
					if ( container.requestFullscreen ) {
						await container.requestFullscreen()
					} else if ( container.webkitRequestFullscreen ) {
						container.webkitRequestFullscreen()
					} else if ( container.msRequestFullscreen ) {
						container.msRequestFullscreen()
					} else {
						setPseudoFullscreen( container, true )
						get().actions.setIsFullscreen( true )
						emitter.fire( 'fullscreen:change', { active: true } )
					}
					if ( isTouchDevice() ) {
						try {
							const orientation: LockableScreenOrientation = window.screen.orientation
							await orientation.lock?.( 'landscape' )
						} catch ( err ) {
							fullscreenLogger.debug( 'Screen orientation lock failed', err )
						}
					}
				} else if ( pseudo ) {
					setPseudoFullscreen( container, false )
					get().actions.setIsFullscreen( false )
					emitter.fire( 'fullscreen:change', { active: false } )
				} else {
					if ( doc.exitFullscreen ) {
						await doc.exitFullscreen()
					} else if ( doc.webkitExitFullscreen ) {
						doc.webkitExitFullscreen()
					} else if ( doc.msExitFullscreen ) {
						doc.msExitFullscreen()
					}
				}
			},
			seekTo: ( time, source = 'api' ) => {
				const { videoElement, duration, currentTime } = get()
				const safeTime = Math.max( 0, Math.min( duration || 0, time ) )
				const from = videoElement?.currentTime ?? currentTime
				const { to: guardedTime } = resolveSeek( { from, to: safeTime, source } )
				if ( emitter.fire( 'before:seek', { from, to: guardedTime, requestedTo: safeTime, source } ).defaultPrevented ) return 0
				if ( videoElement ) videoElement.currentTime = guardedTime
				set( { currentTime: guardedTime } )
				return guardedTime - from
			},
			seekToPercent: ( percent, source = 'api' ) => {
				const { actions, duration } = get()
				return actions.seekTo( ( duration || 0 ) * Math.min( 100, Math.max( 0, percent ) ) / 100, source )
			},
			seekToStart: ( source = 'api' ) => get().actions.seekTo( 0, source ),
			seekToEnd: ( source = 'api' ) => {
				const { actions, duration } = get()
				return actions.seekTo( duration || 0, source )
			},
			frameStep: ( direction, source = 'api' ) => {
				const { videoElement, actions } = get()
				if ( !videoElement?.paused ) return 0
				return actions.seekTo( videoElement.currentTime + direction * FRAME_DURATION, source )
			},
			nextChapter: ( source = 'api' ) => {
				const { videoElement, currentTime, timelineChapters = [], actions } = get()
				const time = videoElement?.currentTime ?? currentTime
				const next = timelineChapters.find( ( chapter ) => chapter.playable !== false && chapter.startTime > time )
				return next ? actions.seekTo( next.startTime, source ) : 0
			},
			prevChapter: ( source = 'api' ) => {
				const { videoElement, currentTime, timelineChapters = [], actions } = get()
				const time = videoElement?.currentTime ?? currentTime
				// Within the first seconds of a chapter, go to the one before it; later, restart the current one.
				const previous = timelineChapters.filter( ( chapter ) => chapter.playable !== false && chapter.startTime < time - CHAPTER_RESTART_THRESHOLD ).at( -1 )
				return previous ? actions.seekTo( previous.startTime, source ) : 0
			},
			setActiveTrack: ( trackId, source ) => {

				const { videoElement, selectedTrack, activeTrack, areCaptionsEnabled, actions } = get()

				if ( !videoElement ) return

				let selectedTrackDetails = selectedTrack
				Array.from( videoElement.textTracks ).forEach( ( track, index ) => {
					const isMatch = track.id === trackId || track.label === trackId || track.language === trackId || index === trackId
					if ( isMatch ) {
						selectedTrackDetails = track
					}
					if ( trackId !== null && isMatch && ( track.kind === 'subtitles' || track.kind === 'captions' ) ) {
						track.mode = 'hidden'
					} else if ( track.kind === 'subtitles' || track.kind === 'captions' ) {
						track.mode = 'disabled'
					}
				} )

				set( { selectedTrack: selectedTrackDetails, activeTrack: trackId || activeTrack, areCaptionsEnabled: trackId !== null } )
				actions.eventHandlers.syncTranscriptTrack()
				fireCaptionsChange(
					videoElement,
					{ enabled: areCaptionsEnabled, track: selectedTrack },
					{ enabled: trackId !== null, track: selectedTrackDetails },
				)
			},
			selectCaptions: ( index ) => {
				const { videoElement, actions } = get()
				if ( !videoElement ) return
				if ( index === null ) return actions.setActiveTrack( null )

				const track = Array.from( videoElement.textTracks )[index]
				if ( !track || ( track.kind !== 'subtitles' && track.kind !== 'captions' ) ) return
				// setActiveTrack and the transcript sync match tracks by id, label or language.
				actions.setActiveTrack( track.id || track.label || track.language || index )
			},
			toggleCaptions: ( state?: boolean ) => {
				const { videoElement, selectedTrack, activeTrack, areCaptionsEnabled, actions } = get()
				if ( !videoElement ) return

				const tracks = Array.from( videoElement.textTracks )
				if ( tracks.length === 0 ) return

				const nextState = state ?? !areCaptionsEnabled

				const targetTrack = nextState ? ( activeTrack || tracks[0].id || tracks[0].label || 0 ) : null

				let selectedTrackDetails = selectedTrack

				tracks.forEach( ( track, index ) => {
					// Check if this track matches our target
					const isMatch = targetTrack !== null && (
						track.id === targetTrack ||
						track.label === targetTrack ||
						track.language === targetTrack ||
						index === targetTrack
					)

					if ( isMatch ) {
						selectedTrackDetails = track
					}

					if ( targetTrack !== null && isMatch && ( track.kind === 'subtitles' || track.kind === 'captions' ) ) {
						track.mode = 'hidden'
					} else if ( track.kind === 'subtitles' || track.kind === 'captions' ) {
						track.mode = 'disabled'
					}
				} )

				set( { selectedTrack: nextState ? selectedTrackDetails : null, activeTrack: nextState ? targetTrack : activeTrack, areCaptionsEnabled: nextState } )
				actions.eventHandlers.syncTranscriptTrack()
				fireCaptionsChange(
					videoElement,
					{ enabled: areCaptionsEnabled, track: selectedTrack },
					{ enabled: nextState, track: selectedTrackDetails },
				)
			},
			handleKeyDown: ( event ) => {
				const { keyboard, actions } = get()
				handleKeyboardEvent( event, {
					keyboard,
					platform: detectPlatform(),
					actions,
					player: instance,
					logger: keyboardLogger,
					// The same key closes it again; `repeat` is already blocked for this toggle.
					onShowShortcuts: () => set( { isShortcutsOverlayOpen: !get().isShortcutsOverlayOpen } ),
				} )
			},
			setShortcutsOverlayOpen: ( open ) => set( { isShortcutsOverlayOpen: open } ),
			handlePiPToggle: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return

				const enter = !document.pictureInPictureElement
				if ( enter && !document.pictureInPictureEnabled ) return
				if ( emitter.fire( 'before:pip', { enter } ).defaultPrevented ) return

				try {
					if ( !enter ) {
						await document.exitPictureInPicture()
					} else {
						await videoElement.requestPictureInPicture()
					}
				} catch ( error ) {
					pipLogger.warn( 'Toggling Picture-in-Picture failed', error )
				}
			},

			// Timeline events actions
			handleAddEvent: () => {
				const { videoElement, duration, editableEvents, actions } = get()
				const currentTime = videoElement?.currentTime || 0
				const newEvent = {
					id: `event-${Date.now()}`,
					startTime: Math.min( currentTime, duration ),
					endTime: Math.min( currentTime, duration ),
					title: `Event ${editableEvents.length + 1}`,
				} as TimelineEvent
				actions.updateEventList( [...editableEvents, newEvent].sort( ( a, b ) => a.startTime - b.startTime ) )
			},
			handleDeleteEvent: ( id ) => {
				const { editableEvents, actions } = get()
				actions.updateEventList( editableEvents.filter( ( event ) => event.id !== id ) )
			},
			handleClickOnEventChip: ( event ) => {
				if ( eventHighlightTimeoutId ) window.clearTimeout( eventHighlightTimeoutId )
				set( { highlightedEventId: String( event.id ) } )
				eventHighlightTimeoutId = window.setTimeout( () => {
					eventHighlightTimeoutId = null
					set( { highlightedEventId: null } )
				}, 2000 )
			},


			eventHandlers: {

				// Glabal Event Handlers
				handlePointerUp: async ( event ) => {
					get().actions.endSeeking( event )
				},
				handlePointerMove: async ( event ) => {
					get().actions.seekPlayback( event )
					if ( get().isSeeking )
						get().actions.eventHandlers.handlePointerMoveOnTimeline( event )
				},

				// Timeline event handlers
				handleMouseDownOnTimeline: async ( event ) => {

					const { options, actions } = get()

					if ( options.seeking === false )
						return

					const isSeekingNow = ( getButtons( event ) & 1 ) === 1
					if ( isSeekingNow ) {
						actions.setSeeking( true )
						await actions.seekPlayback( event )
					}
				},

				handlePointerMoveOnTimeline: async ( event ) => {
					const { videoElement, timelineContainerRef, timelineChapters } = get()

					if ( !timelineContainerRef || !videoElement ) return

					const boundary = timelineContainerRef.getBoundingClientRect()
					const duration = videoElement.duration ?? 0

					const clientX = getClientX( event )

					let percent = Math.min( Math.max( 0, clientX - boundary.x ), boundary.width ) / boundary.width

					timelineContainerRef.style.setProperty( "--infyn8-internal-preview-ratio", `${percent}` )

					const hoveredTime = duration * percent

					const hoveredChapter = timelineChapters?.find( ch => hoveredTime >= ch.startTime && hoveredTime < ch.endTime )

					const newData = {
						time: hoveredTime,
						formattedTime: formatDuration( hoveredTime ),
						percent: percent, // 0-1
						positionX: clientX,
						chapter: hoveredChapter
					}
					set( { timelinePointerMetadata: newData } )

				},


				// Controls Event Handlers
				handlePointerEnter: ( event ) => {
					// On touch, the interactive area owns its own show/hide toggle
					// (see handleInteractionAreaTap) so a tap there doesn't also
					// race this ambient reveal - only reachable interactive-area
					// descendant is the centered play/pause button, which is only
					// visible (and thus only tappable) while controls are already
					// shown, so skipping ambient reveal there is safe. Touches
					// elsewhere (timeline, control bar) keep this ambient
					// reveal/keep-alive behavior unchanged, e.g. so a scrub drag
					// doesn't let the 5s timer hide controls mid-gesture.
					if ( event.pointerType === 'touch' && event.target instanceof Element && event.target.closest( `[${INTERACTION_AREA_ATTRIBUTE}]` ) ) {
						return
					}

					clearControlsAutoHideTimer( get, set )

					if ( !get().controlsVisible ) set( { controlsVisible: true } )

					if ( event.type !== 'mouseenter' ) {
						armControlsAutoHideTimer( get, set )
					}
				},

				handlePointerLeave: ( event ) => {
					clearControlsAutoHideTimer( get, set )
					armControlsAutoHideTimer( get, set )
				},

				// Touch-only: tapping the interactive area's background (or the
				// centered play/pause button's area) toggles controls visibility
				// directly, instead of the hover-driven reveal above. See the
				// touch guard at the top of handlePointerEnter.
				handleInteractionAreaTap: () => {
					clearControlsAutoHideTimer( get, set )

					if ( get().controlsVisible ) {
						set( { controlsVisible: false } )
						return
					}

					set( { controlsVisible: true } )
					armControlsAutoHideTimer( get, set )
				},

				// Keyboard focus moving onto a control (e.g. Tab) reveals hidden controls.
				handleControlsFocus: () => {
					if ( !hasKeyboardFocusInControls( get ) ) return

					clearControlsAutoHideTimer( get, set )
					if ( !get().controlsVisible ) set( { controlsVisible: true } )
					armControlsAutoHideTimer( get, set )
				},

				// Tracks
				syncVideoTracks: () => {
					const { videoElement, actions } = get()
					if ( !videoElement ) return

					const { setActiveTrack, setTracks, } = actions

					const nativeTracks = Array.from( videoElement.textTracks ) as TrackProps[]
					const subsAndCaptionsTracks = nativeTracks.filter( t => ( t.kind === 'subtitles' || t.kind === 'captions' ) )
					const chaptersTracks = nativeTracks.filter( t => ( t.kind === 'chapters' ) )

					const ensureCueIds = ( track: TrackProps ) => {
						if ( track.cues && track.cues.length > 0 ) {
							Array.from( track.cues ).forEach( ( cue, cueIndex ) => {
								if ( !cue.id ) {
									cue.id = `${cueIndex + 1}`
								}
							} )
							return true
						}
						return false
					}

					const extractChapters = ( track: TrackProps ) => {

						const { timelineChapters, videoDuration } = get()

						const chapters: TimelineChapter[] = []
						if ( track.cues && track.cues.length > 0 ) {
							Array.from( track.cues ).forEach( ( cue, cueIndex ) => {
								const cueId = `${cueIndex + 1}`

								// Skip if already parsed
								if ( timelineChapters?.some( c => c.id === cueId ) ) return

								let startTime = cue.startTime
								let endTime = cue.endTime

								if ( videoDuration > 0 ) {
									if ( startTime >= videoDuration ) return

									startTime = Math.max( 0, startTime )
									endTime = Math.min( videoDuration, endTime )
								}

								// Skip invalid zero-width or inverted ranges
								if ( endTime <= startTime ) return

								chapters.push( {
									startTime,
									endTime,
									title: typeof window !== 'undefined' && cue instanceof VTTCue ? cue.text : '',
									id: cueId,
								} )
							} )

							if ( chapters.length > 0 ) {
								set( { timelineChapters: _normalizeTimelineChapters( chapters, videoDuration ) } )
							}
						}
					}


					// Process initially loaded tracks
					nativeTracks.forEach( ensureCueIds )

					// Always detach the previous chapter listener: the handler below is a new closure on every call,
					// so removeEventListener with it would never match the one attached last time.
					chapterCueChangeCleanup?.()
					chapterCueChangeCleanup = null

					if ( chaptersTracks.length > 0 ) {
						// Enforce mode to trigger network fetch if it hasn't started yet
						// Browser won't load the file if mode === 'disabled'
						chaptersTracks.forEach( ct => {
							if ( ct.mode === 'disabled' ) ct.mode = 'hidden'
						} )

						const activeChapter = chaptersTracks.find( ct => ct.mode === 'showing' || ct.mode === 'hidden' )

						if ( activeChapter ) {
							// 1. Try to set IDs immediately in case they are already loaded
							ensureCueIds( activeChapter )

							const handleChapterCueChange = ( event: Event | TrackEvent ) => {
								const target = event.target as TrackProps
								if ( !target ) return

								ensureCueIds( target )
								extractChapters( activeChapter )

								const { activeCues, cues } = target


								if ( activeCues ) {
									// Read at event time; a destructure from when syncVideoTracks ran would be stale.
									const { announcedChapterIndex, timelineChapters = [] } = get()

									// An index into `timelineChapters`, not the cue list: that list also holds filler chapters for the
									// gaps between cues, so the two only line up when the chapters leave no gaps. Matched by start time.
									let currentChapterIndex = -1
									Array.from( cues || [] ).forEach( ( cue ) => {
										if ( !activeCues.getCueById( cue.id ) ) return

										const start = Math.max( 0, cue.startTime )
										const index = timelineChapters.findIndex( ( ch ) => start >= ch.startTime && start < ch.endTime )
										if ( index !== -1 ) {
											currentChapterIndex = index
											const chapter = timelineChapters[index]
											if ( chapter.pauseOnExit )
												cue.onexit = () => {
													videoElement.pause()
												}
										}
									} )

									set( { currentChapterIndex: currentChapterIndex } )
									if ( currentChapterIndex !== announcedChapterIndex ) {
										set( { announcedChapterIndex: currentChapterIndex } )
										emitter.fire( 'chapter:change', {
											index: currentChapterIndex,
											previousIndex: announcedChapterIndex ?? -1,
											chapter: timelineChapters[currentChapterIndex] ?? null,
										} )
									}

									const chapter = timelineChapters[currentChapterIndex]
									if ( chapter && !_resolveChapterPlayableState( timelineChapters, videoElement.currentTime ) ) {
										videoElement.pause()
										videoElement.currentTime = chapter.startTime
									} else if ( chapter && chapter.pauseOnEnter )
										videoElement.pause()
								}
							}

							activeChapter.addEventListener( 'cuechange', handleChapterCueChange )
							chapterCueChangeCleanup = () => activeChapter.removeEventListener( 'cuechange', handleChapterCueChange )
						}
					}

					if ( subsAndCaptionsTracks.length > 0 ) {
						setTracks( subsAndCaptionsTracks as TrackProps[] )
					}
					set( { areCaptionsAvailable: subsAndCaptionsTracks.length > 0 } )

					const currentlyShowing = subsAndCaptionsTracks.find( t => t.mode === 'showing' || t.mode === 'hidden' )

					if ( currentlyShowing ) {
						setActiveTrack( currentlyShowing.id || currentlyShowing.label || currentlyShowing.language )
					} else {
						setActiveTrack( null )
					}
				},

				syncTranscriptTrack: () => {
					const { videoElement, activeTrack, videoDuration } = get()

					const extractTranscriptCues = ( track: TrackProps ): TranscriptCue[] => {
						const cues: TranscriptCue[] = []
						if ( !track.cues || track.cues.length === 0 ) return cues

						Array.from( track.cues ).forEach( ( cue, cueIndex ) => {
							if ( !cue.id ) cue.id = `${cueIndex + 1}`

							let startTime = cue.startTime
							let endTime = cue.endTime

							if ( videoDuration > 0 ) {
								if ( startTime >= videoDuration ) return
								startTime = Math.max( 0, startTime )
								endTime = Math.min( videoDuration, endTime )
							}

							if ( endTime <= startTime ) return

							cues.push( {
								id: cue.id,
								startTime,
								endTime,
								text: typeof window !== 'undefined' && cue instanceof VTTCue ? stripCueMarkup( cue.text ) : '',
							} )
						} )

						return cues
					}

					const resetTranscript = () => {
						transcriptCueChangeCleanup?.()
						transcriptCueChangeCleanup = null
						set( { transcriptCues: EMPTY_ARRAY, currentTranscriptCueIndex: -1 } )
					}

					if ( !videoElement || activeTrack === null ) {
						resetTranscript()
						return
					}

					const activeNativeTrack = Array.from( videoElement.textTracks ).find(
						( t ) => ( t.kind === 'subtitles' || t.kind === 'captions' ) &&
							( t.id === activeTrack || t.label === activeTrack || t.language === activeTrack )
					) as TrackProps | undefined

					if ( !activeNativeTrack ) {
						resetTranscript()
						return
					}

					// Remove whatever listener a previous call attached before wiring a new one -
					// closes the reference over the exact track/handler it was actually added with.
					transcriptCueChangeCleanup?.()

					set( { transcriptCues: extractTranscriptCues( activeNativeTrack ) } )

					const handleTranscriptCueChange = ( event: Event | TrackEvent ) => {
						const target = event.target as TrackProps
						if ( !target ) return

						const { activeCues } = target
						const { transcriptCues: cues, currentTranscriptCueIndex } = get()

						let currentIndex = -1
						if ( activeCues ) {
							cues.forEach( ( cue, cueIdx ) => {
								if ( activeCues.getCueById( cue.id ) ) currentIndex = cueIdx
							} )
						}

						if ( currentIndex !== currentTranscriptCueIndex ) {
							set( { currentTranscriptCueIndex: currentIndex } )
							emitter.fire( 'cue:change', { index: currentIndex, cue: cues[currentIndex] ?? null } )
						}
					}

					activeNativeTrack.addEventListener( 'cuechange', handleTranscriptCueChange )
					transcriptCueChangeCleanup = () => activeNativeTrack.removeEventListener( 'cuechange', handleTranscriptCueChange )
				}
			},

			// Event handeler
			handleAddEventClick: () => {
				const { editOptions, actions } = get()
				if ( editOptions?.canAddTimelineEvents ) {
					actions.handleAddEvent()
				}
			},
			handleEventMarkerPointerDown: ( event, eventId ) => {
				const { isEditModeActive, timelineContainerRef, editOptions, actions } = get()
				if ( !isEditModeActive || !timelineContainerRef || editOptions?.canScrubTimelineEvents === false ) return
				event.preventDefault()
				event.stopPropagation()
				actions.setDraggingEventId( eventId + '' )
			},
			handleEventDrag: ( event ) => {
				const { draggingEventId, timelineContainerRef, videoElement, duration, editableEvents, actions } = get()
				if ( !draggingEventId || !timelineContainerRef || !videoElement ) return
				const boundary = timelineContainerRef!.getBoundingClientRect()
				const offsetX = Math.min( Math.max( 0, getClientX( event ) - boundary.left ), boundary.width )
				const percent = boundary.width > 0 ? offsetX / boundary.width : 0
				const time = percent * duration
				actions.setDraggingTime( time )
				videoElement!.currentTime = time
				const updated = editableEvents.map( ( item ) => (
					item.id === draggingEventId
						? { ...item, startTime: time, endTime: time + ( ( item.endTime ?? item.startTime ) - item.startTime ) }
						: item
				) )
				actions.updateEventList( updated )
			},
			handleEventDragStop: () => {
				const { draggingEventId, videoContainerRef, actions } = get()
				const draggedId = draggingEventId
				actions.setDraggingEventId( null )
				actions.setDraggingTime( null )
				if ( draggedId && videoContainerRef ) {
					// Only this player's elements; event ids are not unique across players.
					const element = Array.from( videoContainerRef.querySelectorAll<HTMLElement>( '[data-event-id]' ) )
						.find( ( el ) => el.dataset.eventId === draggedId )
					if ( element ) {
						element.focus( { preventScroll: true } )
						element.scrollIntoView?.( { inline: 'center', behavior: 'smooth' } )
					}
				}
			},
			updateTimelineCssVars: () => {
				const { timelineContainerRef, mousePositionOnTimeline } = get()
				const boundary = timelineContainerRef?.getBoundingClientRect()
				if ( !boundary || !timelineContainerRef ) return
				const { timelinePercent = 0 } = mousePositionOnTimeline || {}
				timelineContainerRef?.style.setProperty( '--infyn8-internal-preview-position', `${timelinePercent!}` )
			},

			// Reset
			// Clears playback state, then re-applies the live config with the last props.
			reset: () => {
				const props = syncedInput?.props ?? {}
				syncedInput = null
				get().actions.clearTimers()
				set( {
					timelineContainerRef: null,
					controlsContainerRef: null,
					videoContainerRef: null,
					fullscreenElement: null,
					attachmentDataLoading: false,
					isInFullscreenMode: false,
					videoPlayerStatus: VIDEO_PLAYER_STATUS.LOADING,
					isEditModeActive: false,
					showReplayBtn: false,
					isBuffering: true,
					isSeeking: false,
					wasPaused: false,
					isPaused: true,
					controls: true,
					error: null,
					isReady: false,
					hasStarted: false,
					controlsVisible: false,
					controlsVisibilityTimeoutId: null,
					seekFlash: null,
					seekFlashTimeoutId: null,
					isShortcutsOverlayOpen: false,
					openPopperCount: 0,
					triggeredEvents: new Set(),
					draggingEventId: null,
					draggingTime: null,
					editableEvents: [],
					maxTimeWatched: 0,
					videoProgress: 0,
					currentTime: 0,
					lastTime: 0,
					duration: 0,
					videoDuration: 0,
					volume: 1,
					lastVolume: 1,
					timelineEvents: [],
					editModePossible: false,
				} )
				get().actions.syncProps( getPlayerConfig(), props )
			},
		}
	} ) )

	// Shared by instance.state and useVideoPlayerState, so both hand out the same object.
	const getPublicState = createPublicStateReader( store.getState )
	const instance = createVideoPlayerInstance( store, emitter, getPublicState )

	return Object.assign( store, { logger, emitter, instance, getPublicState } )
}
