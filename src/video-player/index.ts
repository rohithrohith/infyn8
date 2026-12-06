// Video player
export { VideoPlayer, type VideoPlayerProps } from '../core/video-player/VideoPlayer'

// Building blocks for custom controls (`controls={false}` + children)
export {
	PlayButton,
	SeekButton,
	VolumeControl,
	TimeDisplay,
	Timeline,
	ChaptersMenu,
	CaptionsButton,
	PlaybackRateMenu,
	QualityMenu,
	PiPButton,
	CastButton,
	SettingsMenu,
	FullscreenButton,
	VideoPlayerButton,
	type SeekButtonProps,
	type VideoPlayerButtonProps,
} from './controls'

// Layout
export { CONTROL_IDS, DEFAULT_LAYOUT } from './layout'
export type {
	ControlId,
	LayoutControl,
	LayoutItem,
	LayoutGroup,
	LayoutRegion,
	LayoutBar,
	LayoutBarGroups,
	LayoutRow,
	LayoutRowGroups,
	InteractionAreaLayout,
	VideoPlayerLayout,
	VideoPlayerNarrowLayout,
} from './layout'

// Theme
export { DEFAULT_THEME, THEME_CSS_VARS, themeToCssVars, type VideoPlayerTheme, type VideoPlayerThemeToken } from './theme'

// Classes
export { DEFAULT_VIDEO_PLAYER_CLASSES, DEFAULT_CHAPTERS_LIST_CLASSES, DEFAULT_TRANSCRIPT_CLASSES } from '../constants/defaults'
export type { VideoPlayerClasses, VideoPlayerClassOverrides, ClassOverrides, ChaptersListClasses, TranscriptClasses } from '../types/video-player/defaults.types'

// Icons
export type { VideoPlayerIcons, VideoPlayerIconName } from '../constants/icons'

// Component overrides
export { DEFAULT_COMPONENTS } from './defaultComponents'
export type {
	VideoPlayerComponents,
	SpinnerProps,
	ErrorOverlayProps,
	StartOverlayProps,
	CenterPlayButtonProps,
	SeekFlashProps,
	ShortcutsOverlayProps,
	TooltipProps,
	TooltipPlacement,
} from './components'
export type { ShortcutsOverlayGroup, ShortcutsOverlayItem } from './keyboard/overlay'

// Strings (translations)
export { DEFAULT_STRINGS, formatString, formatPlayerString, type VideoPlayerStrings, type VideoPlayerStringPlaceholders, type VideoPlayerTemplateString } from './strings'

// Keyboard shortcuts
export { DEFAULT_KEYBOARD_BINDINGS, type KeyboardAction } from './keyboard/defaults'
export type { KeyBinding, KeyboardPlatform, ParsedBinding } from './keyboard/binding'
export { formatBinding, toAriaKeyShortcuts, type ShortcutAction, type KeyNameStrings } from './keyboard/labels'
export { useShortcutLabel, useAriaKeyShortcuts } from '../contexts/VideoPlayerContext'
export type {
	KeyboardBindings,
	KeyboardOptions,
	KeyboardScope,
	CustomKeyboardAction,
	CustomKeyboardActionContext,
	ResolvedKeyboard,
	ResolvedBinding,
	ResolvedCustomKeyboardAction,
} from './keyboard/types'

// Events
export { useVideoPlayerEvent } from '../core/useVideoPlayerEvent'
export { useVideoPlayerInstance } from '../contexts/VideoPlayerContext'
export type {
	VideoPlayerEventMap,
	VideoPlayerEvent,
	VideoPlayerEventHandler,
	VideoPlayerEventHandlerProps,
	VideoPlayerEventPropNames,
	VideoPlayerEventPropName,
	VideoPlayerAnyEvent,
	VideoPlayerWildcardHandler,
	VideoPlayerCustomEvent,
	SeekSource,
} from './events'
export type { ListenerOptions, Dispose } from '../shared/events/emitter'
export type { VideoPlayerInstance } from './instance'

// State
export { useVideoPlayerState } from '../core/useVideoPlayerState'
export type { VideoPlayerState, VideoPlayerCaptionsState, VideoPlayerTextTrack, VideoPlayerError } from './state'
export type { QualityLevel, NormalizedTrackState } from '../types/video-player/player.types'

// Logging
export { useVideoPlayerLogger } from '../contexts/VideoPlayerContext'

// Timeline preview (hover thumbnails)
export type { TimelinePreviewProps as VideoPlayerPreviewOptions } from '../components/video-player/timeline/TimelinePreviewContainer'

// Control options (the `options`, `editOptions` and `defaults` props)
export type { VideoPlayerOptions, ControllerOptionValue, VideoPlayerEditOptions, VideoPlayerDefaults } from '../types/video-player/player.types'

// Timeline data (the `timelineData` prop)
export type { TimelineData, TimelineChapter, TimelineEvent } from '../types/video-player/player.types'

// Chapters list (standalone, prop-driven)
export { default as ChaptersList, type ChaptersListProps } from '../components/video-player/chapters/ChaptersList'

// Transcript (standalone, prop-driven)
export { default as Transcript, type TranscriptProps } from '../components/video-player/transcript/Transcript'
export type { TranscriptCue } from '../types/video-player/player.types'

// Text tracks (the `tracks` prop)
export type { VideoPlayerTrack } from '../types/video-player/player.types'
