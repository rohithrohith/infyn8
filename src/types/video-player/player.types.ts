import type { ComponentType, KeyboardEvent, ReactNode, SyntheticEvent } from 'react'
import { Icons, VideoPlayerClasses } from './defaults.types'
import type { EventBus } from '../../core/eventBus'
import type { VideoPlayerEventKey } from '../../constants/events'
import type { TimelinePreviewProps } from '../../components/video-player/timeline/TimelinePreviewContainer'
import type { ControlPosition, RightControlId } from './components.types'
import type { TapSide } from '../../utilities/video-player/helpers'
import type { LoggerOptions } from '../../shared/logger'
import Hls from 'hls.js'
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
interface CustomTimelineEvent {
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
}

export type TimelineEvent = CustomTimelineEvent & Omit<TextTrack, keyof CustomTimelineEvent>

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
}

export interface TrackProps extends TextTrack {
	src: string
	default?: boolean
}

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
	seekingforward?: ControllerOptionValue
	seekPlus10?: ControllerOptionValue
	seekMinus10?: ControllerOptionValue
	forward?: ControllerOptionValue
	backward?: ControllerOptionValue
}

export type KeyBindingAction =
	| 'togglePlay'
	| 'seekForward'
	| 'seekBackward'
	| 'volumeUp'
	| 'volumeDown'
	| 'toggleMute'
	| 'toggleFullscreen'
	| 'togglePiP'

export type KeyBindingsMap = Record<KeyBindingAction, string>

export interface VideoPlayerEditOptions {
	canScrubTimelineEvents?: boolean
	canDeleteTimelineEvents?: boolean
	canAddTimelineEvents?: boolean
}

/** A single swappable component (no built-in list to preserve, or a whole-region override). */
export interface LayoutSlot {
	enabled?: boolean
	component?: Element | React.ReactElement
}

/** A swappable group of components (replaces a built-in descriptor list wholesale). */
export interface LayoutGroupSlot {
	enabled?: boolean
	components?: ( Element | string | React.ReactElement )[]
}

/** A left/right-split bar, e.g. the control bars. `enabled: false` hides both halves. */
export interface LayoutSplitBar {
	enabled?: boolean
	left?: LayoutGroupSlot
	right?: LayoutGroupSlot
}

export interface VideoPlayerComponentsLayout {
	/** Above the Timeline. Empty by default - nothing built-in renders here yet. */
	controlsBarTop?: LayoutSplitBar

	/** Below the Timeline. left: play/seek/volume/time/chapters. right: captions/pip/playbackRate/cast/settings/fullscreen. */
	controlsBar?: LayoutSplitBar

	/** Top-right corner row. By default holds the right-group controls positioned 'top' while the player is narrow. */
	topRight?: LayoutGroupSlot

	/** Whole-component override/hide for the scrub bar; no per-marker slotting. */
	timeline?: LayoutSlot

	interactionArea?: {
		/** Whole-area override/hide. When set, nothing below is consulted. */
		enabled?: boolean
		component?: Element | React.ReactElement

		playPause?: LayoutSlot
		leftSeekBlock?: LayoutSlot
		rightSeekBlock?: LayoutSlot
		bufferLoader?: LayoutSlot
		seekFlash?: LayoutSlot
		captionsOverlay?: LayoutSlot
	}
}

interface CustomVideoPlayerProps {
	src: string
	poster?: string
	classes?: VideoPlayerClasses
	controls?: boolean
	fallback?: ReactNode
	errorFallback?: ReactNode
	children?: ReactNode
	// Extra content rendered inside the player wrapper, outside the native <video> element,
	// so consumer components (e.g. Transcript) can reach the store via VideoPlayerContext.
	panel?: ReactNode
	tracks?: TrackProps[]

	// Timeline Data
	timelineData?:
	{
		events?: TimelineEvent[]
		chapters?: TimelineChapter[]
	}

	// Configs
	defaults?: VideoPlayerDefaults
	options?: VideoPlayerOptions
	editOptions?: VideoPlayerEditOptions
	keyBindings?: Partial<KeyBindingsMap>
	seekStep?: number
	preview?: Partial<TimelinePreviewProps>
	controlPositions?: Partial<Record<RightControlId, ControlPosition>>
	narrowBreakpoint?: number
	layout?: VideoPlayerComponentsLayout,
	/** Overrides the global configureLogger() settings for this player instance only. */
	logger?: LoggerOptions

	// Callbacks
	onEvent?: ( payload: any ) => void
	onEventsChange?: ( events: TimelineEvent[] ) => void


	editMode?: boolean
	fullscreenElement?: HTMLElement | null
}

export type VideoPlayerProps = CustomVideoPlayerProps & Omit<React.ComponentPropsWithoutRef<'video'>, keyof CustomVideoPlayerProps>

export interface VideoPlayerControlsProps {
	classes: VideoPlayerClasses
}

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

	// Data (internal)
	mousePositionOnTimeline?: { timelinePercent?: number, globalX?: number }
	controlsVisibilityTimeoutId: number | null
	seekFlash: SeekFlashState | null
	seekFlashTimeoutId: number | null
	openPopperCount: number
	triggeredEvents: Set<string | number>
	editableEvents: TimelineEvent[]
	areCaptionsAvailable?: boolean
	draggingEventId: string | null
	captionStyles: CaptionStyles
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

	// Data (video state)
	timeDisplayType: 'normal' | 'inverted'
	playbackRate: number
	volume: number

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
	keyBindings: KeyBindingsMap
	actionsByKey: Partial<Record<string, KeyBindingAction>>
	seekStep: number
	controlPositions: Record<RightControlId, ControlPosition>
	narrowBreakpoint: number
	previewConfig: Partial<TimelinePreviewProps> | null
	layout: VideoPlayerComponentsLayout
	editModePossible: boolean
	areCaptionsEnabled: boolean,
	playbackRateOptions?: number[]
	userEventCallbacks: {
		onEnded?: ( event: any ) => any,
		onPlay?: ( event: any ) => any,
		onPause?: ( event: any ) => any,
		onTimeUpdate?: ( event: any ) => any,
	}

	// Timeline events Callbacks
	onEventsChangeCallback: ( ( events: TimelineEvent[] ) => void ) | null
	onEventCallback: ( ( payload: any, videoElement: HTMLVideoElement | null ) => void ) | null

	// Defaults, user values mergables
	classes: VideoPlayerClasses,
	icons: Icons,

	// Event bus (one per instance, not reset by actions.reset())
	eventBus: EventBus<VideoPlayerEventKey>,

	actions: {

		eventHandlers: {

			// Global Event Handlers
			handlePointerUp: ( event: any ) => Promise<void>,
			handlePointerMove: ( event: any ) => Promise<void>,


			// Video Player Event handers
			handleOnCanPlay: ( event: SyntheticEvent<HTMLVideoElement> ) => Promise<void>
			handleLoadedMetadata: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handleVolumeChange: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handleProgress: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handlePlaying: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handleWaiting: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handleError: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handlePause: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handlePlay: ( event: SyntheticEvent<HTMLVideoElement> ) => void
			handleTimeUpdate: ( event: SyntheticEvent<HTMLVideoElement> ) => void

			// Timeline
			handleMouseDownOnTimeline: ( event: any ) => Promise<void>
			handlePointerMoveOnTimeline: ( event: any ) => Promise<void>

			// Controls
			handlePointerLeave: ( controlsOrEvent?: any ) => void
			handlePointerEnter: ( event: any ) => void
			handleInteractionAreaTap: () => void

			// Tracks
			syncVideoTracks: ( event?: TrackEvent | Event ) => void
			syncTranscriptTrack: () => void
		},

		// Hsl
		initHls: ( videoElement: HTMLVideoElement, src: string ) => void
		destroyHls: () => void
		setQuality: ( qualityIndex: number ) => void

		// Event handlers
		updateTimelineCssVars: () => void
		handleEventMarkerPointerDown: ( event: any, eventId: string | number ) => void
		handleEventDrag: ( event: any ) => void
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

		// Config setters
		setCallbacks: ( callbacks: { onEvent?: ( payload: any ) => void; onEventsChange?: ( events: TimelineEvent[] ) => void } ) => void
		setOptions: ( options: VideoPlayerOptions ) => void
		setEditOptions: ( options: VideoPlayerEditOptions ) => void
		setKeyBindings: ( overrides: Partial<KeyBindingsMap> ) => void
		setLoggerOptions: ( options: LoggerOptions | undefined ) => void
		setSeekStep: ( value: number ) => void
		setControlPositions: ( positions: Partial<Record<RightControlId, ControlPosition>> ) => void
		setNarrowBreakpoint: ( px: number ) => void
		setPreviewConfig: ( config: Partial<TimelinePreviewProps> ) => void
		setLayout: ( layout: VideoPlayerComponentsLayout ) => void
		setDefaults: ( defaults: VideoPlayerDefaults ) => void
		setTimelineEvents: ( events: TimelineEvent[] ) => void
		setClasses: ( classes: VideoPlayerClasses ) => void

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
		setTimelineData: ( chapters: TimelineChapter[], events: TimelineEvent[] ) => void
		setTimelineChapters: ( chapters: TimelineChapter[] ) => void
		loadChaptersFromArray: ( chapters: TimelineChapter[] ) => void
		loadTimelineEvents: ( events: TimelineEvent[] ) => void

		// Tracks
		setTracks: ( tracks: TrackProps[] ) => void
		setActiveTrack: ( trackId: string | number | null, source?: string ) => void
		toggleCaptions: ( newState?: boolean ) => void

		// Video player controls
		setCaptionStyles: ( updates: Partial<CaptionStyles> ) => void
		handlePiPToggle: ( event: any ) => Promise<void>
		seekPlayback: ( event: any ) => Promise<void>
		setSeeking: ( isSeeking: boolean ) => void
		setPlaybackRate: ( value: number ) => void
		setVolume: ( value: number ) => void
		endSeeking: ( event: any ) => void
		toggleTimeDisplayType: () => void
		seekTo: ( time: number ) => void
		togglePlay: () => Promise<void>
		calculateDuration: () => void
		pause: () => Promise<void>
		play: () => Promise<void>
		loadDefaults: () => void
		// Returns the actual seconds moved (0 when gated by options, or clamped/snapped
		// to the same position) so callers can show what really happened, not what was requested.
		seekMinusTen: ( multiplier?: number ) => number
		seekPlusTen: ( multiplier?: number ) => number
		triggerSeekFlash: ( side: TapSide, amount: number ) => void
		toggleMute: () => void

		// Timeline event actions
		handleClickOnEventChip: ( event: TimelineEvent ) => void
		handleDeleteEvent: ( id: string | number ) => void
		handleAddEvent: () => void

		// Fullscreen event handler and toggler
		toggleFullScreen: () => Promise<void>
		handleFullScreenChange: () => void

		// Keyboard event handler
		handleKeyDown: ( event: KeyboardEvent ) => void

		// Reset
		reset: () => void
	}
}
