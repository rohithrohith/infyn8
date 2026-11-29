// Video player
export { VideoPlayer, type VideoPlayerProps } from '../core/video-player/VideoPlayer'
export type { ControlPosition, RightControlId } from '../types/video-player/components.types'

// Keyboard shortcuts
export { DEFAULT_KEYBOARD_BINDINGS, type KeyboardAction } from './keyboard/defaults'
export type { KeyBinding, KeyboardPlatform, ParsedBinding } from './keyboard/binding'
export { formatBinding, toAriaKeyShortcuts, type ShortcutAction } from './keyboard/labels'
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
	SeekSource,
} from './events'
export type { VideoPlayerInstance } from './instance'

// Logging
export { useVideoPlayerLogger } from '../contexts/VideoPlayerContext'

// Chapters list (standalone, prop-driven)
export { default as ChaptersList, type ChaptersListProps } from '../components/video-player/chapters/ChaptersList'

// Transcript (standalone, prop-driven)
export { default as Transcript, type TranscriptProps } from '../components/video-player/transcript/Transcript'
export type { TranscriptCue } from '../types/video-player/player.types'
