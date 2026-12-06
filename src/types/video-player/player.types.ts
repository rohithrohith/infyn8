import type { PointerEvent as ReactPointerEvent, ReactNode, TouchEvent as ReactTouchEvent } from 'react'
import type { VideoPlayerClasses, VideoPlayerClassOverrides } from './defaults.types'
import type { VideoPlayerIcons } from '../../constants/icons'
import type { VideoPlayerStrings } from '../../video-player/strings'
import type { TimelinePreviewProps } from '../../components/video-player/timeline/TimelinePreviewContainer'
import type { VideoPlayerLayout } from '../../video-player/layout'
import type { TapSide } from '../../utilities/video-player/helpers'
import type { LoggerOptions } from '../../shared/logger'
import type { SeekSource, VideoPlayerEventHandlerProps } from '../../video-player/events'
import type { VideoPlayerInstance } from '../../video-player/instance'
import type { KeyboardOptions, ResolvedKeyboard } from '../../video-player/keyboard/types'
import type { VideoPlayerTheme } from '../../video-player/theme'
import type { VideoPlayerComponents } from '../../video-player/components'
import type Hls from 'hls.js'
import type { ResolvedPlayerConfig } from '../../core/playerConfig'
// loadingStatus is a boolean now (true = loading)

export type ControllerOptionValue = boolean | 'disabled'

// Shared by the double-tap seek flash (feature 11d) and the keyboard-seek flash
// (feature 14) - both sides of the same transient indicator, triggered from
// different places but rendered identically.
export interface SeekFlashState {
	side: TapSide
	amount: number
}

// DATA 
/** A timeline event: marked on the timeline and fires `timeline:event` when playback reaches `startTime`. Times are in seconds. */
export interface TimelineEvent {
	id: string
	startTime: number
	endTime: number
	title: string
	displayLabel?: string
	type?: 'info-chip' | 'custom' | string
	description?: string
	eventIndex?: number
	triggerRequired?: boolean
	data?: Record<string, unknown>
	pauseOnEnter?: boolean
}

/** A chapter passed through `timelineData`. Times are in seconds. */
export interface TimelineChapter {
	id: string
	startTime: number
	endTime: number
	title: string
	description?: string
	thumbnail?: string
	playable?: boolean
	className?: string
	pauseOnExit?: boolean
	pauseOnEnter?: boolean
}

export interface TrackProps extends TextTrack {
	src: string
	default?: boolean
}

/** A text track passed in the `tracks` prop, rendered as a `<track>` in the `<video>`. */
export interface VideoPlayerTrack {
	/** The WebVTT file. */
	src: string
	/** The track's language tag, e.g. `'en'` (the `<track srclang>`). */
	language?: string
	/** The name shown in the captions menu. */
	label?: string
	/** Default `'subtitles'`. */
	kind?: TextTrackKind
	/** Shown by default. */
	default?: boolean
}

/** A pointer or touch event, native or React: the timeline handlers are both document listeners and element props. */
export type PointerOrTouchEvent = PointerEvent | TouchEvent | ReactPointerEvent | ReactTouchEvent

export interface TranscriptCue {
	id: string
	startTime: number
	endTime: number
	text: string
}

export interface NormalizedTrackState {
	id: number
	label: string
	language: string
	kind: string
	mode: "showing" | "hidden" | "disabled"
}


/** The `timelineData` prop: chapters and timeline events. */
export interface TimelineData {
	chapters?: TimelineChapter[]
	events?: TimelineEvent[]
}

export interface QualityLevel {
	index: number
	height: number
	width: number
	bitrate: number
	label: string
}

export interface VideoPlayerDefaults {
	start?: number
	start_percent?: number
	volume?: number
}

export interface TimelinePointerDetails {
	time: number
	formattedTime: string
	percent: number
	positionX: number
	chapter?: TimelineChapter
}

export interface CaptionStyles {
	fontFamily?: { label: string, value: string },
	fontSize?: { label: string, value: string },
	color?: { label: string, value: string },
	bgColor?: { label: string, value: string },
	bgOpacity?: { label: string, value: number },
	captionOpacity?: { label: string, value: number },
	padding?: { label: string, value: number },
}

export interface VideoPlayerOptions {
	volume?: ControllerOptionValue
	seeking?: ControllerOptionValue
	seekingforward?: boolean
	seekPlus10?: ControllerOptionValue
	seekMinus10?: ControllerOptionValue
	forward?: ControllerOptionValue
	backward?: ControllerOptionValue
}

export interface VideoPlayerEditOptions {
	canScrubTimelineEvents?: boolean
	canDeleteTimelineEvents?: boolean
	canAddTimelineEvents?: boolean
}

interface CustomVideoPlayerProps {
	src: string
	poster?: string
	/** Extra classes per element, added to the defaults and to configurePlayer()'s classes. */
	classes?: VideoPlayerClassOverrides
	/** Theme tokens, set as `--infyn8-*` variables on the player root; merged per token over configurePlayer(). */
	theme?: Partial<VideoPlayerTheme>
	/** Replacement icons by name, over configurePlayer()'s. Hoist the object: inline JSX is new every render. */
	icons?: Partial<VideoPlayerIcons>
	/** Replacement text by key, over configurePlayer()'s and the built-in English. Missing keys keep the default. */
	strings?: Partial<VideoPlayerStrings>
	/** Replacement internal components by name, over configurePlayer()'s. Hoist the object: inline components remount every render. */
	components?: Partial<VideoPlayerComponents>
	/** `false` hides the built-in controls, e.g. to build your own from the exported controls in `children`. Default `true`. */
	controls?: boolean
	fallback?: ReactNode
	/**
	 * `<track>` and `<source>` elements go into the `<video>`. Everything else renders in an overlay over the
	 * video (class `overlay`), inside the player, so it stays visible in fullscreen and can use the exported
	 * controls and hooks. When `tracks` has entries, it replaces the `<track>` children; `<source>` children stay.
	 */
	children?: ReactNode
	// Extra content rendered inside the player wrapper, outside the native <video> element,
	// so consumer components (e.g. Transcript) can reach the store via VideoPlayerContext.
	panel?: ReactNode
	tracks?: VideoPlayerTrack[]

	timelineData?: TimelineData

	// Configs
	defaults?: VideoPlayerDefaults
	options?: VideoPlayerOptions
	editOptions?: VideoPlayerEditOptions
	/** Keyboard shortcuts; layered over configurePlayer(). `false` disables them. */
	keyboard?: boolean | KeyboardOptions
	seekStep?: number
	/** Thumbnails above the timeline while hovering or seeking; layered over configurePlayer() per field. */
	preview?: Partial<TimelinePreviewProps>
	/** Ms of inactivity before the controls hide; overrides configurePlayer(). Default 5000, `0` never hides them. */
	controlsHideDelay?: number
	/** Shows the Cast button and loads Google's Cast sender SDK. Off by default; overrides configurePlayer(). */
	cast?: boolean
	/** Which controls render where, including on narrow players; layered over configurePlayer(). */
	layout?: VideoPlayerLayout
	/** Overrides the global configureLogger() settings for this player instance only. */
	logger?: LoggerOptions

	editMode?: boolean
	fullscreenElement?: HTMLElement | null

	/** Receives the player's imperative API. Listeners added through it work right away, before the media loads. */
	ref?: React.Ref<VideoPlayerInstance>
}

export type VideoPlayerProps = CustomVideoPlayerProps & VideoPlayerEventHandlerProps
	& Omit<React.ComponentPropsWithoutRef<'video'>, keyof CustomVideoPlayerProps | keyof VideoPlayerEventHandlerProps>

/** The props VideoPlayer layers over configurePlayer() through `syncProps`. */
export type VideoPlayerSyncedProps = Pick<VideoPlayerProps,
	'classes' | 'icons' | 'strings' | 'components' | 'options' | 'editOptions' | 'defaults' | 'keyboard' | 'seekStep' | 'preview'
	| 'controlsHideDelay' | 'cast' | 'layout' | 'logger' | 'timelineData'>

export interface VideoPlayerStoreState {

	// Internal vars
	_timelineEvents: TimelineEvent[]
	_timelineChapters: TimelineChapter[]

	// Refs
	videoElement: HTMLVideoElement | null
	timelineContainerRef: HTMLElement | null
	controlsContainerRef: HTMLElement | null
	videoContainerRef: HTMLElement | null
	videoWrapperRef: HTMLElement | null
	fullscreenElement: HTMLElement | null

	// State
	isEditingCaptionStyles: boolean
	attachmentDataLoading: boolean
	isInFullscreenMode: boolean
	videoPlayerStatus: string
	loadingStatus: boolean
	isEditModeActive: boolean
	showReplayBtn: boolean
	isBuffering: boolean
	isPiPActive: boolean
	isSeeking: boolean
	wasPaused: boolean
	isPlaying: boolean
	isPaused: boolean
	controls: boolean
	isMuted: boolean
	error: unknown
	/** The current source fired 'ready' (first canplay after loadedmetadata); false again once 'emptied' fires. */
	isReady: boolean
	/** The current source has played; false again once 'emptied' fires. Hides the start overlay. */
	hasStarted: boolean

	// Data (internal)
	mousePositionOnTimeline?: { timelinePercent?: number, globalX?: number }
	/** The controls are shown (rendered as `data-controls-visible` on the player root). */
	controlsVisible: boolean
	controlsVisibilityTimeoutId: number | null
	seekFlash: SeekFlashState | null
	seekFlashTimeoutId: number | null
	isShortcutsOverlayOpen: boolean
	openPopperCount: number
	triggeredEvents: Set<string | number>
	editableEvents: TimelineEvent[]
	areCaptionsAvailable?: boolean
	draggingEventId: string | null
	captionStyles: CaptionStyles
	/** Caption CSS custom properties set through `setCaptionStyles`, rendered on this player's root. */
	captionCssVars: Record<string, string>
	/** Timeline event marker briefly highlighted after its chip is clicked. */
	highlightedEventId: string | null
	draggingTime: number | null
	timelinePointerMetadata: TimelinePointerDetails,
	maxTimeWatched: number
	videoProgress: number
	videoDuration: number
	currentTime: number
	lastTime: number
	duration: number
	buffered: number

	// hsl
	hlsInstance: Hls | null
	qualityLevels: QualityLevel[]
	currentQuality: number
	/** The level hls.js is playing; differs from `currentQuality` (-1) while ABR is on. -1 until known. */
	activeQuality: number

	// Data (video state)
	timeDisplayType: 'normal' | 'inverted'
	playbackRate: number
	/** The real level (0-1), also while muted. */
	volume: number
	/** The last audible volume; unmuting at 0 restores it (0.5 if there was none). */
	lastVolume: number

	// Timeline Custom Data (Custom UX improvements Data)
	currentChapterIndex: number
	// Last chapter index actually announced via the chapterchange event bus key. Kept separate
	// from currentChapterIndex, whose 0 default would otherwise collide with a real chapter index.
	announcedChapterIndex: number | null
	timelineChapters?: TimelineChapter[]
	timelineEvents?: TimelineEvent[]
	tracks: TrackProps[],
	activeTrack: string | number | null
	selectedTrack: TrackProps | TextTrack | null
	transcriptCues: TranscriptCue[]
	// Unlike currentChapterIndex, -1 is a safe "nothing active" sentinel here: caption cues
	// have gaps between them, so there is no real cue index that -1 could collide with.
	currentTranscriptCueIndex: number


	// User preferenced configs
	defaults: VideoPlayerDefaults,
	options: VideoPlayerOptions,
	editOptions: VideoPlayerEditOptions
	keyboard: ResolvedKeyboard
	seekStep: number
	controlsHideDelay: number
	castEnabled: boolean
	previewConfig: Partial<TimelinePreviewProps> | null
	/** Built-ins <- configurePlayer() <- prop, layered with layerLayouts(). */
	layout: VideoPlayerLayout
	editModePossible: boolean
	areCaptionsEnabled: boolean,
	playbackRateOptions?: number[]
	// Defaults, user values mergables
	classes: VideoPlayerClasses,
	icons: VideoPlayerIcons,
	strings: VideoPlayerStrings,
	/** Only the overrides: configurePlayer() <- prop. Each component falls back to its own default. */
	components: Partial<VideoPlayerComponents>,

	actions: {

		eventHandlers: {

			// Global Event Handlers
			handlePointerUp: () => Promise<void>,
			handlePointerMove: ( event: PointerOrTouchEvent ) => Promise<void>,

			// Timeline
			handleMouseDownOnTimeline: ( event: PointerOrTouchEvent ) => Promise<void>
			handlePointerMoveOnTimeline: ( event: PointerOrTouchEvent ) => Promise<void>

			// Controls
			handlePointerLeave: () => void
			handlePointerEnter: ( event: ReactPointerEvent ) => void
			handleInteractionAreaTap: () => void
			handleControlsFocus: () => void

			// Tracks
			syncVideoTracks: ( event?: TrackEvent | Event ) => void
			syncTranscriptTrack: () => void
		},

		// Hsl
		initHls: ( videoElement: HTMLVideoElement, src: string ) => void
		/** Reloads the last source given to initHls and seeks back to where playback was. */
		retry: () => void
		destroyHls: () => void
		setQuality: ( qualityIndex: number ) => void

		// Event handlers
		updateTimelineCssVars: () => void
		handleEventMarkerPointerDown: ( event: PointerOrTouchEvent, eventId: string | number ) => void
		handleEventDrag: ( event: PointerOrTouchEvent ) => void
		handleAddEventClick: () => void
		handleEventDragStop: () => void

		// Ref setters
		setFullscreenElement: ( element: HTMLElement | null ) => void
		setTimelineContainerRef: ( ref: HTMLElement | null ) => void
		setControlsContainerRef: ( ref: HTMLElement | null ) => void
		setVideoPlayerRef: ( ref: HTMLVideoElement | null ) => void
		setVideoContainerRef: ( ref: HTMLElement | null ) => void

		// Popper visibility tracking
		registerPopperOpen: () => void
		registerPopperClose: () => void
		/** Cancels pending auto-hide and seek-flash timers; called on unmount. */
		clearTimers: () => void

		// Config
		/** Applies `props` over `config` (and the built-ins); called by VideoPlayer whenever either changes. */
		syncProps: ( config: ResolvedPlayerConfig, props: VideoPlayerSyncedProps ) => void
		setTimelineEvents: ( events: TimelineEvent[] ) => void

		// State setters
		setAttachmentDataLoading: ( value: boolean ) => void
		setIsSubtitleEnabled: ( value: boolean ) => void
		setIsEditModeActive: ( value: boolean ) => void
		setLoadingStatus: ( value: boolean ) => void
		setShowReplayBtn: ( value: boolean ) => void
		setIsFullscreen: ( value: boolean ) => void
		setIsBuffering: ( value: boolean ) => void
		setIsPiPActive: ( value: boolean ) => void
		setWasPaused: ( value: boolean ) => void
		setIsSeeking: ( value: boolean ) => void
		setControls: ( value: boolean ) => void
		setIsPaused: ( value: boolean ) => void
		setError: ( value: unknown ) => void

		// Data Setters
		updateEditableEvents: ( events: TimelineEvent[] ) => void
		updateEventList: ( nextEvents: TimelineEvent[] ) => void
		setDraggingEventId: ( id: string | null ) => void
		setDraggingTime: ( time: number | null ) => void
		setMaxTimeWatched: ( value: number ) => void


		// Timeline Custom Data (Custom UX improvements Data)
		setTimelineChapters: ( chapters: TimelineChapter[] ) => void
		loadChaptersFromArray: ( chapters: TimelineChapter[] ) => void
		loadTimelineEvents: ( events: TimelineEvent[] ) => void

		// Tracks
		setTracks: ( tracks: TrackProps[] ) => void
		setActiveTrack: ( trackId: string | number | null ) => void
		toggleCaptions: ( newState?: boolean ) => void
		/** Shows the subtitles/captions track at `index` in `video.textTracks`, or turns captions off for `null`. */
		selectCaptions: ( index: number | null ) => void

		// Video player controls
		setCaptionStyles: ( updates: Partial<CaptionStyles> ) => void
		handlePiPToggle: () => Promise<void>
		seekPlayback: ( event: PointerOrTouchEvent, source?: SeekSource ) => Promise<void>
		setSeeking: ( isSeeking: boolean ) => void
		setPlaybackRate: ( value: number ) => void
		setVolume: ( value: number ) => void
		endSeeking: () => void
		toggleTimeDisplayType: () => void
		// Seeks to `time`, clamped to the duration and redirected by the seek resolvers. Like the seek actions
		// below, returns the signed seconds actually moved (0 when cancelled by 'before:seek').
		seekTo: ( time: number, source?: SeekSource ) => number
		/** `percent` is 0-100. */
		seekToPercent: ( percent: number, source?: SeekSource ) => number
		seekToStart: ( source?: SeekSource ) => number
		seekToEnd: ( source?: SeekSource ) => number
		/** Steps one frame (1/30 s) forward or back; does nothing while playing. */
		frameStep: ( direction: 1 | -1, source?: SeekSource ) => number
		/** Seeks to the start of the next playable chapter in `timelineChapters`. */
		nextChapter: ( source?: SeekSource ) => number
		/** Seeks to the start of the current chapter, or of the previous one within its first 3 s. Skips unplayable chapters. */
		prevChapter: ( source?: SeekSource ) => number
		/** Moves to the next higher / lower value in `playbackRateOptions`. */
		speedUp: () => void
		speedDown: () => void
		/** Changes the volume by `delta`, rounded to 2 decimals and clamped to 0-1. */
		stepVolume: ( delta: number ) => void
		togglePlay: () => Promise<void>
		calculateDuration: () => void
		pause: () => Promise<void>
		play: () => Promise<void>
		loadDefaults: () => void
		// Returns the actual seconds moved (0 when gated by options, or clamped/snapped
		// to the same position) so callers can show what really happened, not what was requested.
		seekMinusTen: ( multiplier?: number, source?: SeekSource ) => number
		seekPlusTen: ( multiplier?: number, source?: SeekSource ) => number
		triggerSeekFlash: ( side: TapSide, amount: number ) => void
		toggleMute: () => void
		/** Mutes or unmutes, with toggleMute's rules; does nothing when already in that state. */
		setMuted: ( muted: boolean ) => void

		// Timeline event actions
		handleClickOnEventChip: ( event: TimelineEvent ) => void
		handleDeleteEvent: ( id: string | number ) => void
		handleAddEvent: () => void

		// Fullscreen event handler and toggler
		toggleFullScreen: () => Promise<void>

		// Keyboard event handler
		handleKeyDown: ( event: KeyboardEvent ) => void
		setShortcutsOverlayOpen: ( open: boolean ) => void

		// Reset
		reset: () => void
	}
}
