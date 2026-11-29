// Video player
export { VideoPlayer, type VideoPlayerProps } from '../core/video-player/VideoPlayer'
export type { ControlPosition, RightControlId } from '../types/video-player/components.types'

// Key bindings
export { DEFAULT_KEY_BINDINGS } from '../constants/keyBindings'
export type { KeyBindingAction, KeyBindingsMap } from '../types/video-player/player.types'

// Events
export { useVideoPlayerEvents, useVideoPlayerEvent } from '../core/useVideoPlayerEvents'
export { VIDEO_PLAYER_EVENTS, type VideoPlayerEventKey } from '../constants/events'

// Logging
export { useVideoPlayerLogger } from '../contexts/VideoPlayerContext'

// Chapters list (standalone, prop-driven)
export { default as ChaptersList, type ChaptersListProps } from '../components/video-player/chapters/ChaptersList'

// Transcript (standalone, prop-driven)
export { default as Transcript, type TranscriptProps } from '../components/video-player/transcript/Transcript'
export type { TranscriptCue } from '../types/video-player/player.types'
