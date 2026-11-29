// Video player
export { VideoPlayer, type VideoPlayerProps } from '../core/video-player/VideoPlayer'
export type { ControlPosition, RightControlId } from '../types/video-player/components.types'

// Key bindings
export { DEFAULT_KEY_BINDINGS } from '../constants/keyBindings'
export type { KeyBindingAction, KeyBindingsMap } from '../types/video-player/player.types'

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
