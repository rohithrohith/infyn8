import { create } from 'zustand'
import type { VideoPlayerStoreState, TimelineEvent, TimelineChapter, TrackProps, QualityLevel, TranscriptCue } from '../types/video-player/player.types'
import { ICONS } from '../constants/icons'
import { EMPTY_ARRAY, SEEK_FLASH_DISPLAY_MS } from '../constants/defaults'
import { VIDEO_PLAYER_EVENTS, type VideoPlayerEventKey } from '../constants/events'
import { _normalizeTimelineChapters, _normalizeTimelineEvents, _resolveChapterPlayableState, _resolveChapterSeekTarget, captionSettingsToCssVarsMap, formatDuration, getClientX, stripCueMarkup } from '../utilities/video-player/helpers'
import { getPlayerConfig } from '../core/playerConfig'
import { createEventBus } from '../core/eventBus'
import { resolveKeyBindings } from '../utilities/keyBindings'
import { createLogger, type LoggerOptions } from '../shared/logger'
import { KeyboardEvent, SyntheticEvent } from 'react'
import Hls from 'hls.js'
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

// Shared by handlePointerEnter, handlePointerLeave, and handleInteractionAreaTap -
// all three need to cancel whatever auto-hide timer is already pending before
// deciding what happens next.
function clearControlsAutoHideTimer ( get: GetVideoPlayerState, set: SetVideoPlayerState ) {
	const { controlsVisibilityTimeoutId } = get()
	if ( controlsVisibilityTimeoutId ) {
		window.clearTimeout( controlsVisibilityTimeoutId )
		set( { controlsVisibilityTimeoutId: null } )
	}
}

// Shared by the same three handlers - arms the 5s timer that hides the
// controls again, unless a popper (settings/chapters menu, etc.) is open.
function armControlsAutoHideTimer ( get: GetVideoPlayerState, set: SetVideoPlayerState ) {
	const timeoutId = window.setTimeout( () => {
		const { controlsContainerRef: currentRef } = get()
		if ( !currentRef?.classList.contains( 'opened-popper' ) ) {
			currentRef?.classList.remove( 'controls-visible' )
		}
		set( { controlsVisibilityTimeoutId: null } )
	}, 5000 )

	set( { controlsVisibilityTimeoutId: timeoutId } )
}

export const createVideoPlayerStore = () => {
	// Not store state - the latest `logger` prop, read live by the instance logger on every call.
	let loggerOptions: LoggerOptions | undefined
	const logger = createLogger( () => loggerOptions ?? {}, 'video-player' )
	const hlsLogger = logger.child( 'hls' )
	const keyboardLogger = logger.child( 'keyboard' )
	const fullscreenLogger = logger.child( 'fullscreen' )
	const pipLogger = logger.child( 'pip' )

	const playerConfig = getPlayerConfig()
	const eventBus = createEventBus<VideoPlayerEventKey>()
	const initialKeyBindings = resolveKeyBindings( [playerConfig.keyBindings], keyboardLogger )

	// Not store state - a plain closure ref so syncTranscriptTrack can remove the exact
	// listener it previously attached, not a same-named-but-different closure.
	let transcriptCueChangeCleanup: ( () => void ) | null = null

	const store = create<VideoPlayerStoreState>( ( set, get ) => ( {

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
		isMuted: false,

		// Data (internal)
		mousePositionOnTimeline: { globalX: 0, timelinePercent: 0 },
		controlsVisibilityTimeoutId: null,
		seekFlash: null,
		seekFlashTimeoutId: null,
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
		captionStyles: {
			fontFamily: { label: "Sans", value: "Sans Serif" },
			fontSize: { label: "100%", value: "100%" },
			color: { label: "White", value: "#ffffff" },
			bgColor: { label: "Black", value: "#000000" },
			bgOpacity: { label: "75%", value: 0.75 },
			captionOpacity: { label: "100%", value: 1 },
		},

		// Data (video state)
		timeDisplayType: "normal",
		playbackRate: 1,
		volume: 1,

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
		keyBindings: initialKeyBindings.keyBindings,
		actionsByKey: initialKeyBindings.actionsByKey,
		seekStep: playerConfig.seekStep,
		controlPositions: playerConfig.controlPositions,
		narrowBreakpoint: playerConfig.narrowBreakpoint,
		previewConfig: null,
		layout: {},
		editModePossible: false,
		playbackRateOptions: playerConfig.playbackRateOptions,
		userEventCallbacks: {},

		// Timeline events Callbacks
		onEventsChangeCallback: null,
		onEventCallback: null,

		// Defaults, user values mergables
		classes: playerConfig.classes,
		icons: ICONS,

		// Event bus (one per instance, untouched by reset())
		eventBus,

		actions: {

			// Hsl
			initHls: ( videoElement, src ) => {
				get().actions.destroyHls()

				const isHls = typeof src === 'string' && ( src.includes( '.m3u8' ) || src.includes( 'format=m3u8' ) )

				if ( !isHls ) {
					videoElement.src = src
					return
				}

				if ( Hls.isSupported() ) {
					const hls = new Hls( {
						enableWorker: true,
						lowLatencyMode: true,
					} )

					hls.loadSource( src )
					hls.attachMedia( videoElement )

					// 1. Manifest Parsed -> Extract Available Quality Levels
					hls.on( Hls.Events.MANIFEST_PARSED, ( _, data ) => {
						const levels: QualityLevel[] = data.levels.map( ( level, index ) => ( {
							index,
							height: level.height,
							width: level.width,
							bitrate: level.bitrate,
							label: level.height ? `${level.height}p` : `${Math.round( level.bitrate / 1000 )} kbps`,
						} ) )

						set( {
							qualityLevels: levels,
							currentQuality: hls.currentLevel,
						} )
					} )

					// 2. Track quality switches when in Auto mode
					hls.on( Hls.Events.LEVEL_SWITCHED, ( _, data ) => {
						// Only update if currently in Auto mode so UI reflects active resolution
						if ( hls.autoLevelEnabled ) {
							// Optional: store activeAutoLevel if you want to show "Auto (720p)"
						}
					} )

					hls.on( Hls.Events.ERROR, ( _, data ) => {
						if ( !data.fatal ) {
							hlsLogger.warn( `Recoverable HLS error: ${data.details}`, data )
							return
						}

						hlsLogger.error( `Fatal HLS error (${data.type}): ${data.details}`, data )
						switch ( data.type ) {
							case Hls.ErrorTypes.NETWORK_ERROR:
								hls.startLoad()
								break
							case Hls.ErrorTypes.MEDIA_ERROR:
								hls.recoverMediaError()
								break
							default:
								get().actions.destroyHls()
								break
						}
					} )

					set( { hlsInstance: hls } )
				} else if ( videoElement.canPlayType( 'application/vnd.apple.mpegurl' ) ) {
					// Safari Native Support
					videoElement.src = src
				} else {
					videoElement.src = src
				}
			},

			setQuality: ( qualityIndex: number ) => {
				const { hlsInstance } = get()
				if ( hlsInstance ) {
					// Setting to -1 enables ABR (Auto Bitrate Switching)
					// Setting to 0+ locks to a specific quality level
					hlsInstance.currentLevel = qualityIndex
					set( { currentQuality: qualityIndex } )
				}
			},

			destroyHls: () => {
				const { hlsInstance } = get()
				if ( hlsInstance ) {
					hlsInstance.destroy()
					set( { hlsInstance: null, qualityLevels: [], currentQuality: -1 } )
				}
			},

			// Ref setters
			setVideoPlayerRef: ( videoElement ) => { set( { videoElement } ) },
			setTimelineContainerRef: ( element ) => set( { timelineContainerRef: element } ),
			setControlsContainerRef: ( element ) => set( { controlsContainerRef: element } ),
			setVideoContainerRef: ( element ) => set( { videoContainerRef: element } ),
			setFullscreenElement: ( element ) => set( { fullscreenElement: element } ),

			// Popper visibility tracking - shared across every popper (Settings, chapters,
			// both overflow "more" menus) so the auto-hide-controls timer only sees
			// 'opened-popper' removed once the *last* open popper closes, not whenever
			// any one of them does.
			registerPopperOpen: () => {
				const { controlsContainerRef, openPopperCount } = get()
				const next = openPopperCount + 1
				set( { openPopperCount: next } )
				if ( next === 1 ) controlsContainerRef?.classList.add( 'opened-popper' )
			},
			registerPopperClose: () => {
				const { controlsContainerRef, openPopperCount } = get()
				const next = Math.max( 0, openPopperCount - 1 )
				set( { openPopperCount: next } )
				if ( next === 0 ) controlsContainerRef?.classList.remove( 'opened-popper' )
			},

			// Configs setters
			setClasses: ( classes ) => set( { classes } ),
			setDefaults: ( defaults ) => set( state => ( { defaults: { ...state.defaults, ...defaults } } ) ),
			setOptions: ( options ) => set( state => ( { options: { ...state.options, ...options } } ) ),
			setEditOptions: ( options ) => set( state => ( { editOptions: { ...state.editOptions, ...options } } ) ),
			setKeyBindings: ( overrides ) => {
				const resolved = resolveKeyBindings( [playerConfig.keyBindings, overrides], keyboardLogger )
				set( { keyBindings: resolved.keyBindings, actionsByKey: resolved.actionsByKey } )
			},
			setLoggerOptions: ( options ) => {
				loggerOptions = options
			},
			setSeekStep: ( value ) => set( { seekStep: value } ),
			setControlPositions: ( positions ) => set( state => ( { controlPositions: { ...state.controlPositions, ...positions } } ) ),
			setNarrowBreakpoint: ( px ) => set( { narrowBreakpoint: px } ),
			setPreviewConfig: ( config ) => set( { previewConfig: config } ),
			setLayout: ( layout ) => set( { layout } ),

			setCallbacks: ( { onEvent, onEventsChange } ) => {
				if ( typeof onEvent === 'function' ) {
					set( { onEventCallback: onEvent } )
				}
				if ( typeof onEventsChange === 'function' ) {
					set( { onEventsChangeCallback: onEventsChange } )
				}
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
				const { videoPlayerStatus, eventBus } = get()
				set( { error: value, videoPlayerStatus: value ? VIDEO_PLAYER_STATUS.ERROR : videoPlayerStatus } )
				if ( value ) eventBus.emit( VIDEO_PLAYER_EVENTS.ERROR, value )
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
				const { onEventsChangeCallback } = get()
				const normalized = normalizeEvents( nextEvents )
				set( {
					editableEvents: normalized,
					timelineEvents: normalized.map( ( event ) => ( { ...event } ) ),
				} )
				if ( typeof onEventsChangeCallback === 'function' ) {
					onEventsChangeCallback?.( normalized.map( ( event ) => ( { ...event } ) ) )
				}
			},
			loadDefaults: () => {
				const { videoElement, defaults } = get()
				if ( !videoElement ) return
				videoElement.volume = defaults?.volume ?? 1
				videoElement.muted = defaults?.volume === 0
				if ( defaults?.start ) {
					videoElement.currentTime = defaults?.start || 0
				} else if ( typeof defaults?.start_percent === 'number' ) {
					let startTime = ( ( defaults?.start_percent ?? 0 ) / 100 ) * videoElement.duration
					if ( defaults?.start_percent === 100 ) {
						startTime -= 10
						startTime = startTime < 0 ? 0 : startTime
					}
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

			setTimelineData: ( chapters: TimelineChapter[] = EMPTY_ARRAY, events: TimelineEvent[] = EMPTY_ARRAY ) => {
				set( {
					_timelineChapters: Array.isArray( chapters ) ? chapters : EMPTY_ARRAY,
					_timelineEvents: Array.isArray( events ) ? events : EMPTY_ARRAY,
				} )
			},

			loadChaptersFromArray: ( customChapters ) => {

				const { videoElement, actions, videoDuration, duration } = get()
				if ( !videoElement ) return

				const currentDuration = videoDuration || duration || videoElement.duration

				const existingTracks = Array.from( videoElement.textTracks )
				existingTracks.forEach( track => {
					if ( track.kind === 'chapters' && track.label === 'LoadedChapters' ) {
						track.mode = 'disabled'
					}
				} )

				const nativeTrack = videoElement.addTextTrack( 'chapters', 'LoadedChapters', 'en' )

				nativeTrack.mode = 'hidden'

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
						startTime: ch.startTime,
						endTime: ch.endTime,
						title: ch.title,
						id: cueId,
						description: ch.description,
						thumbnail: ch.thumbnail,
						playable: ch.playable,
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

				// 1. Disable and cleanup existing metadata tracks created by this loader
				const existingTracks = Array.from( videoElement.textTracks )
				existingTracks.forEach( ( track ) => {
					if ( track.kind === 'metadata' && track.label === 'TimelineEventsTrack' ) {
						track.mode = 'disabled'
						if ( track.cues ) {
							Array.from( track.cues ).forEach( ( cue ) => track.removeCue( cue ) )
						}
					}
				} )

				const nativeTrack = videoElement.addTextTrack( 'metadata', 'TimelineEventsTrack', 'en' )

				nativeTrack.mode = 'hidden'

				const formattedEvents: TimelineEvent[] = []

				customEvents.forEach( ( evt, index ) => {
					const cueId = evt.id || `event-${index + 1}`

					const cue = new VTTCue( evt.startTime, evt.endTime, JSON.stringify( evt ) )

					cue.id = cueId

					cue.onenter = () => {
						const { onEventCallback } = get()
						if ( onEventCallback ) {
							onEventCallback( evt, videoElement )
						}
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
				const { captionStyles } = get()
				const newValues = { ...captionStyles } as any

				for ( const key in updates ) {
					if ( !Object.hasOwn( updates, key ) ) continue

					const k = key as keyof typeof captionSettingsToCssVarsMap

					const propertySetter = captionSettingsToCssVarsMap[k]

					document.documentElement.style.setProperty( propertySetter, String( updates[k]?.value ) )
					newValues[k] = updates[k]
				}

				set( { captionStyles: newValues } )
			},

			// VideoPlayer controls
			calculateDuration: () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				set( { duration: videoElement.duration && isFinite( videoElement.duration ) ? videoElement.duration : 0, videoDuration: videoElement.duration && isFinite( videoElement.duration ) ? videoElement.duration : 0 } )
			},
			toggleMute: () => {
				const { videoElement, eventBus } = get()
				if ( !videoElement ) return
				videoElement.muted = !videoElement.muted
				const volume = videoElement.muted ? 0 : videoElement.volume
				set( { volume, isMuted: videoElement.muted } )
				eventBus.emit( VIDEO_PLAYER_EVENTS.VOLUME_CHANGE, volume, videoElement.muted )
			},
			setVolume: ( value ) => {
				const { videoElement, eventBus } = get()
				if ( videoElement ) {
					videoElement.volume = value
					videoElement.muted = value === 0
				}
				set( { volume: value, isMuted: value === 0 } )
				eventBus.emit( VIDEO_PLAYER_EVENTS.VOLUME_CHANGE, value, value === 0 )
			},
			togglePlay: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				try {
					if ( videoElement.paused ) {
						await videoElement.play()
						set( { isPlaying: true } )
					} else {
						await videoElement.pause()
						set( { isPlaying: false } )
					}
				} catch ( err ) {
					logger.debug( 'togglePlay was interrupted or rejected', err )
				}
			},
			play: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				try {
					await videoElement.play()
				} catch ( err ) {
					logger.debug( 'play() was interrupted or rejected', err )
				}
			},
			pause: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return
				try {
					await videoElement.pause()
				} catch ( err ) {
					logger.debug( 'pause() failed', err )
				}
			},
			setPlaybackRate: ( value: number ) => {
				const { videoElement } = get()
				if ( videoElement ) {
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

			seekPlayback: async ( event ) => {
				const { videoElement, timelineContainerRef, wasPaused, maxTimeWatched, options, actions, isSeeking, controlsContainerRef, timelineChapters } = get()

				if ( !timelineContainerRef || !videoElement || !controlsContainerRef ) return

				const boundary = timelineContainerRef.getBoundingClientRect()

				const clientX = getClientX( event )

				let percent = Math.min( Math.max( 0, clientX - boundary.x ), boundary.width ) / boundary.width

				if ( isSeeking ) {

					const targetTime = percent * videoElement.duration

					const isTryingToSkipAhead = targetTime > maxTimeWatched
					const isForwardRestricted = options?.seekingforward === false

					timelineContainerRef.classList.toggle( 'scrubbing', isSeeking )
					controlsContainerRef.classList.toggle( 'scrubbing', isSeeking )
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

					if ( isTryingToSkipAhead && isForwardRestricted ) {
						videoElement.currentTime = maxTimeWatched
						timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-seconds', `${maxTimeWatched}` )
						timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-percentage', `${( maxTimeWatched / videoElement.duration ) * 100}%` )
						timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-ratio', `${( maxTimeWatched / videoElement.duration )}` )
						percent = ( maxTimeWatched / videoElement.duration ) * 100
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
						const guardedTargetTime = _resolveChapterSeekTarget( timelineChapters ?? [], targetTime )
						videoElement.currentTime = guardedTargetTime
						timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-seconds', `${guardedTargetTime}` )
						timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-percentage', `${( guardedTargetTime / videoElement.duration ) * 100}%` )
						timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-ratio', `${( guardedTargetTime / videoElement.duration )}` )
						actions.updateTimelineCssVars()
					}
					set( { wasPaused: storedVideoPausedState } )
				} else {
					actions.updateTimelineCssVars()
				}

			},

			endSeeking: async () => {
				const { actions, controlsContainerRef, wasPaused, isSeeking, timelineContainerRef, videoElement, eventBus } = get()
				if ( isSeeking ) {
					logger.debug( 'Ending scrubbing' )

					controlsContainerRef?.classList.toggle( 'scrubbing', false )
					timelineContainerRef?.classList.toggle( 'scrubbing', false )
					actions.setSeeking( false )
					if ( wasPaused ) {
						set( { wasPaused: false } )
						await actions.play()
					}
					if ( videoElement ) eventBus.emit( VIDEO_PLAYER_EVENTS.SEEK, videoElement.currentTime )
				}

			},
			seekPlusTen: ( multiplier = 1 ) => {
				const { videoElement, eventBus, seekStep, options, timelineChapters } = get()
				if ( options?.seeking === false || options?.forward === false ) return 0
				if ( !videoElement ) return 0
				const previousTime = videoElement.currentTime
				const newTime = previousTime + seekStep * multiplier
				const clampedTime = newTime >= videoElement.duration ? Math.max( 0, videoElement.duration - 2 ) : newTime
				const guardedTime = _resolveChapterSeekTarget( timelineChapters ?? [], clampedTime )
				videoElement.currentTime = guardedTime
				eventBus.emit( VIDEO_PLAYER_EVENTS.SEEK, guardedTime )
				return Math.abs( guardedTime - previousTime )
			},
			seekMinusTen: ( multiplier = 1 ) => {
				const { videoElement, eventBus, seekStep, options, timelineChapters } = get()
				if ( options?.seeking === false || options?.backward === false ) return 0
				if ( !videoElement ) return 0
				const previousTime = videoElement.currentTime
				const newTime = previousTime - seekStep * multiplier
				const clampedTime = newTime <= 0 ? 0 : newTime
				const guardedTime = _resolveChapterSeekTarget( timelineChapters ?? [], clampedTime )
				videoElement.currentTime = guardedTime
				eventBus.emit( VIDEO_PLAYER_EVENTS.SEEK, guardedTime )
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
			toggleFullScreen: async () => {
				const { fullscreenElement, videoContainerRef, eventBus } = get()
				const container = fullscreenElement || videoContainerRef
				if ( !container ) return
				if ( !document.fullscreenElement ) {
					if ( ( container as any ).requestFullscreen ) {
						await ( container as any ).requestFullscreen()
					} else if ( ( container as any ).webkitRequestFullscreen ) {
						; ( container as any ).webkitRequestFullscreen()
					} else if ( ( container as any ).msRequestFullscreen ) {
						; ( container as any ).msRequestFullscreen()
					}
					try {
						await window.screen.orientation.lock( 'portrait-primary' )
					} catch ( err ) {
						fullscreenLogger.warn( 'Screen orientation lock failed', err )
					}
					set( { isInFullscreenMode: true } )
					container.classList.add( 'fullscreen' )
					eventBus.emit( VIDEO_PLAYER_EVENTS.FULLSCREEN_CHANGE, true )
				} else {
					if ( document.exitFullscreen ) {
						await document.exitFullscreen()
					} else if ( ( document as any ).webkitExitFullscreen ) {
						; ( document as any ).webkitExitFullscreen()
					} else if ( ( document as any ).msExitFullscreen ) {
						; ( document as any ).msExitFullscreen()
					}
					set( { isInFullscreenMode: false } )
					container.classList.remove( 'fullscreen' )
					eventBus.emit( VIDEO_PLAYER_EVENTS.FULLSCREEN_CHANGE, false )
				}
			},
			seekTo: ( time ) => {
				const { videoElement, duration, eventBus, timelineChapters } = get()
				const safeTime = Math.max( 0, Math.min( duration || 0, time ) )
				const guardedTime = _resolveChapterSeekTarget( timelineChapters ?? [], safeTime )
				if ( videoElement ) videoElement.currentTime = guardedTime
				set( { currentTime: guardedTime } )
				eventBus.emit( VIDEO_PLAYER_EVENTS.SEEK, guardedTime )
			},
			handleFullScreenChange: () => {
				const { videoContainerRef } = get()
				if ( !videoContainerRef ) return
				if ( document.fullscreenElement ) {
					set( { isInFullscreenMode: true } )
					videoContainerRef.classList.add( 'fullscreen' )
				} else {
					set( { isInFullscreenMode: false } )
					videoContainerRef.classList.remove( 'fullscreen' )
				}
			},
			setActiveTrack: ( trackId, source ) => {

				const { videoElement, selectedTrack, activeTrack, actions } = get()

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
			},
			handleKeyDown: ( event: KeyboardEvent ) => {
				const { actionsByKey, videoElement, actions } = get()
				const action = actionsByKey[event.code]
				if ( !action ) return

				switch ( action ) {
					case 'togglePlay':
						event.preventDefault()
						actions.togglePlay()
						break
					case 'seekForward': {
						const appliedDelta = actions.seekPlusTen()
						if ( appliedDelta > 0 ) actions.triggerSeekFlash( 'right', Math.round( appliedDelta ) )
						break
					}
					case 'seekBackward': {
						const appliedDelta = actions.seekMinusTen()
						if ( appliedDelta > 0 ) actions.triggerSeekFlash( 'left', Math.round( appliedDelta ) )
						break
					}
					case 'volumeUp': {
						event.preventDefault()
						if ( videoElement && videoElement.volume + 0.1 <= 1 ) {
							actions.setVolume( videoElement.volume + 0.1 )
						}
						break
					}
					case 'volumeDown': {
						if ( !videoElement ) break
						event.preventDefault()
						const nextVolume = Number( ( videoElement.volume - 0.1 ).toFixed( 1 ) )
						if ( nextVolume >= 0 ) {
							actions.setVolume( nextVolume )
						}
						break
					}
					case 'toggleMute':
						actions.toggleMute()
						break
					case 'toggleFullscreen':
						actions.toggleFullScreen()
						break
					case 'togglePiP':
						actions.handlePiPToggle( event )
						break
					default:
						break
				}
			},
			handlePiPToggle: async () => {
				const { videoElement } = get()
				if ( !videoElement ) return

				try {
					if ( document.pictureInPictureElement ) {
						await document.exitPictureInPicture()
					} else if ( document.pictureInPictureEnabled ) {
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
				const marker = document.getElementById( `timeline-event-marker-${event.id}` )
				if ( marker ) {
					marker.classList.add( 'highlighted-video-timeline-event-marker' )
					window.setTimeout( () => {
						marker.classList.remove( 'highlighted-video-timeline-event-marker' )
					}, 2000 )
				}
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

				// Video Player 
				handleOnCanPlay: async ( event ) => {
					const { wasPaused, actions } = get()
					actions.setIsBuffering( false )
					set( { videoPlayerStatus: VIDEO_PLAYER_STATUS.READY } )
					const video = event.target as HTMLVideoElement
				},
				handleError: ( event ) => {
					const { actions } = get()
					const videoElement = event.target as HTMLVideoElement | null
					logger.error( 'Media error', videoElement?.error )
					actions.setError( videoElement?.error ?? true )
					actions.setLoadingStatus( false )
				},
				handlePlaying: ( event ) => {
					const { actions } = get()
					actions.setIsBuffering( false )
				},
				handleWaiting: ( event ) => {
					const { actions } = get()
					actions.setIsBuffering( true )
					actions.setLoadingStatus( true )
				},
				handlePlay: ( event ) => {
					const { controlsContainerRef, actions, eventBus } = get()
					actions.setIsPaused( false )
					controlsContainerRef?.classList.remove( 'paused' )
					actions.setShowReplayBtn( false )
					set( { videoPlayerStatus: VIDEO_PLAYER_STATUS.PLAYING, isPlaying: true } )
					eventBus.emit( VIDEO_PLAYER_EVENTS.PLAY )
				},
				handlePause: ( event ) => {
					const { controlsContainerRef, actions, eventBus } = get()
					actions.setIsPaused( true )
					controlsContainerRef?.classList.add( 'paused' )
					set( { videoPlayerStatus: VIDEO_PLAYER_STATUS.PAUSED, isPlaying: false } )
					eventBus.emit( VIDEO_PLAYER_EVENTS.PAUSE )
				},
				handleVolumeChange: ( event ) => {
					const { videoElement } = get()
					if ( !videoElement ) return
					set( { volume: videoElement.muted ? 0 : videoElement.volume } )
				},
				handleProgress: () => {
					const { videoElement, timelineContainerRef } = get()
					if ( !videoElement || !timelineContainerRef || !videoElement.duration || !isFinite( videoElement.duration ) ) return

					try {
						const bf = videoElement.buffered
						const time = videoElement.currentTime

						for ( let i = 0; i < bf.length; i++ ) {
							if ( bf.start( i ) <= time && time <= bf.end( i ) ) {
								const bufferedEnd = bf.end( i )

								// Directly update buffer CSS property on DOM node
								timelineContainerRef.style.setProperty(
									'--infyn8-videoplayer-buffer-seconds',
									`${bufferedEnd}`
								)
								timelineContainerRef.style.setProperty(
									'--infyn8-videoplayer-buffer-ratio',
									`${bufferedEnd / videoElement.duration}`
								)

								set( { buffered: bufferedEnd } )
								break
							}
						}
					} catch ( err ) {
						logger.debug( 'Reading buffered TimeRanges failed', err )
					}
				},
				handleTimeUpdate: () => {
					const {
						videoElement,
						timelineContainerRef,
						duration,
						lastTime,
						maxTimeWatched,
						eventBus,
					} = get()

					if ( !videoElement || !timelineContainerRef ) return
					const currentTime = videoElement.currentTime
					const safeDuration = duration && isFinite( duration ) ? duration : 1

					// 1. Direct CSS updates for playhead position and progress
					timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-seconds', `${currentTime}` )
					timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-percentage', `${( currentTime / safeDuration ) * 100}%` )
					timelineContainerRef.style.setProperty( '--infyn8-videoplayer-progress-ratio', `${( currentTime / safeDuration )}` )


					// 2. Zustand state updates
					set( { currentTime } )
					eventBus.emit( VIDEO_PLAYER_EVENTS.TIME_UPDATE, currentTime )

					if ( currentTime > maxTimeWatched ) {
						set( { maxTimeWatched: currentTime } )
					}
					if ( currentTime < lastTime ) {
						set( { triggeredEvents: new Set() } )
					}

					set( { lastTime: currentTime } )
				},
				handleLoadedMetadata: ( event ) => {
					const { actions } = get()
					actions.loadDefaults()
					actions.calculateDuration()
					actions.eventHandlers.handleProgress( event )
					actions.setAttachmentDataLoading( false )
					actions.setTimelineChapters( get()._timelineChapters )
					actions.setTimelineEvents( get()._timelineEvents )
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
					const { videoElement, timelineContainerRef, wasPaused, maxTimeWatched, options, actions, isSeeking } = get()

					if ( !timelineContainerRef || !videoElement ) return

					const boundary = timelineContainerRef.getBoundingClientRect()
					const duration = videoElement.duration ?? 0

					const clientX = getClientX( event )

					let percent = Math.min( Math.max( 0, clientX - boundary.x ), boundary.width ) / boundary.width

					timelineContainerRef.style.setProperty( "--infyn8-videoplayer-preview-ratio", `${percent}` )

					const hoveredTime = duration * percent

					const newData = {
						time: hoveredTime,
						formattedTime: formatDuration( hoveredTime ),
						percent: percent, // 0-1
						positionX: clientX,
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
					if ( event.pointerType === 'touch' && event.target instanceof Element && event.target.closest( '[data-infyn8-interaction-area]' ) ) {
						return
					}

					clearControlsAutoHideTimer( get, set )

					const { controlsContainerRef } = get()

					if (
						controlsContainerRef &&
						!controlsContainerRef.classList.contains( 'controls-visible' ) &&
						!controlsContainerRef.classList.contains( 'opened-popper' )
					) {
						controlsContainerRef.classList.add( 'controls-visible' )
					}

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
					const { controlsContainerRef } = get()

					if ( !controlsContainerRef ) return

					clearControlsAutoHideTimer( get, set )

					if ( controlsContainerRef.classList.contains( 'controls-visible' ) ) {
						controlsContainerRef.classList.remove( 'controls-visible' )
						return
					}

					controlsContainerRef.classList.add( 'controls-visible' )
					armControlsAutoHideTimer( get, set )
				},

				// Tracks
				syncVideoTracks: () => {
					const { videoElement, actions, timelineChapters = [] } = get()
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
					nativeTracks.forEach( track => {
						track.src = track.id
						ensureCueIds( track )
					} )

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
									let currentChapter = -1
									Array.from( cues || [] ).forEach( ( chapter, chIdx ) => {
										const cueActive = activeCues.getCueById( chapter.id )

										if ( cueActive ) {
											currentChapter = chIdx
										}
									} )

									const { eventBus, announcedChapterIndex } = get()
									set( { currentChapterIndex: currentChapter } )
									if ( currentChapter !== announcedChapterIndex ) {
										set( { announcedChapterIndex: currentChapter } )
										eventBus.emit( VIDEO_PLAYER_EVENTS.CHAPTER_CHANGE, currentChapter )
									}

									if ( timelineChapters && !_resolveChapterPlayableState( timelineChapters ?? [], videoElement.currentTime ) ) {
										videoElement.pause()
										videoElement.currentTime = timelineChapters[currentChapter].startTime
									}
								}
							}

							// Cleanup old listeners if syncVideoTracks runs multiple times to avoid memory leaks
							activeChapter.removeEventListener( 'cuechange', handleChapterCueChange )
							activeChapter.addEventListener( 'cuechange', handleChapterCueChange )
						}
					}

					if ( subsAndCaptionsTracks.length > 0 ) {
						setTracks( subsAndCaptionsTracks as TrackProps[] )
					}
					set( { areCaptionsAvailable: subsAndCaptionsTracks.length > 0 } )

					const currentlyShowing = subsAndCaptionsTracks.find( t => t.mode === 'showing' || t.mode === 'hidden' )

					if ( currentlyShowing ) {
						setActiveTrack( currentlyShowing.id || currentlyShowing.label || currentlyShowing.language || currentlyShowing.src )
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
							( t.id === activeTrack || t.label === activeTrack || t.language === activeTrack || ( t as TrackProps ).src === activeTrack )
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
						const { transcriptCues: cues, currentTranscriptCueIndex, eventBus } = get()

						let currentIndex = -1
						if ( activeCues ) {
							cues.forEach( ( cue, cueIdx ) => {
								if ( activeCues.getCueById( cue.id ) ) currentIndex = cueIdx
							} )
						}

						if ( currentIndex !== currentTranscriptCueIndex ) {
							set( { currentTranscriptCueIndex: currentIndex } )
							eventBus.emit( VIDEO_PLAYER_EVENTS.TRANSCRIPT_CUE_CHANGE, currentIndex )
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
				timelineContainerRef!.style.setProperty( '--infyn8-videoplayer-progress-ratio', `${percent}` )
				document.getElementById( 'controls-container' )?.classList.add( 'scrubbing' )
				const updated = editableEvents.map( ( item ) => ( item.id === draggingEventId ? { ...item, time } : item ) )
				actions.updateEventList( updated )
			},
			handleEventDragStop: () => {
				const { draggingEventId, actions } = get()
				const draggedId = draggingEventId
				actions.setDraggingEventId( null )
				actions.setDraggingTime( null )
				document.getElementById( 'controls-container' )?.classList.remove( 'scrubbing' )
				if ( draggedId ) {
					const element = document.getElementById( String( draggedId ) )
					if ( element ) {
						element.focus( { preventScroll: true } )
						element.scrollIntoView( { inline: 'center', behavior: 'smooth' } )
					}
				}
			},
			updateTimelineCssVars: () => {
				const { timelineContainerRef, mousePositionOnTimeline } = get()
				const boundary = timelineContainerRef?.getBoundingClientRect()
				if ( !boundary || !timelineContainerRef ) return
				const { timelinePercent = 0 } = mousePositionOnTimeline || {}
				timelineContainerRef?.style.setProperty( '--infyn8-preview-position', `${timelinePercent!}` )
				// if ( isSeeking ) {
				// 	event.preventDefault()
				// 	timelineContainerRef?.classList.add( 'scrubbing' )
				// 	actions.setIsSeeking( true )
				// 	if ( scrubVideoOnMove && videoElement ) {
				// 		videoElement.currentTime = percent * videoElement.duration || 0
				// 	}
				// }
			},

			// Reset
			reset: () =>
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
					controlsVisibilityTimeoutId: null,
					seekFlash: null,
					seekFlashTimeoutId: null,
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
					defaults: playerConfig.defaults,
					options: playerConfig.options,
					editOptions: playerConfig.editOptions,
					keyBindings: initialKeyBindings.keyBindings,
					actionsByKey: initialKeyBindings.actionsByKey,
					seekStep: playerConfig.seekStep,
					controlPositions: playerConfig.controlPositions,
					narrowBreakpoint: playerConfig.narrowBreakpoint,
					layout: {},
					timelineEvents: [],
					onEventsChangeCallback: null,
					onEventCallback: null,
					editModePossible: false,
				} ),
		}
	} ) )

	return Object.assign( store, { logger } )
}
