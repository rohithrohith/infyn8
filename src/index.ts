// // Core Context and Hooks
// export { PlayerContext, type PlayerContextValue } from './core/PlayerContext'
// export { usePlayer } from './core/usePlayer'

// Player configuration
export { configurePlayer, getPlayerConfig, type PlayerConfig } from './core/playerConfig'
export type { ControlPosition, RightControlId } from './types/video-player/components.types'

// Key bindings
export { DEFAULT_KEY_BINDINGS } from './constants/keyBindings'
export type { KeyBindingAction, KeyBindingsMap } from './types/video-player/player.types'

// Event handler service
export { createEventBus, type EventBus, type EventCallback } from './core/eventBus'
export { useVideoPlayerEvents, useVideoPlayerEvent } from './core/useVideoPlayerEvents'
export { VIDEO_PLAYER_EVENTS, type VideoPlayerEventKey } from './constants/events'

// Chapters list (standalone, prop-driven)
export { default as ChaptersList, type ChaptersListProps } from './components/video-player/chapters/ChaptersList'

// Transcript (standalone, prop-driven)
export { default as Transcript, type TranscriptProps } from './components/video-player/transcript/Transcript'
export type { TranscriptCue } from './types/video-player/player.types'

// // Types
// export type { ThemeClasses } from './types/theme'
// export type { SlotProps, PlayerPlugin } from './types/plugin'

// // Primitive Components
// export { Player, type PlayerProps } from './components/Player'
// export { Sources, type SourcesProps } from './components/Sources'
// export { PlayButton, type PlayButtonProps } from './components/PlayButton'
// export { VolumeSlider, type VolumeSliderProps } from './components/VolumeSlider'

// // Slots
// export { LeftGroup } from './slots/LeftGroup'
// export { RightGroup } from './slots/RightGroup'

// // Pre-configured Variants
// export { BaseVideoPlayer, type BaseVideoPlayerProps } from './variants/BaseVideoPlayer'
// export { BaseAudioPlayer, type BaseAudioPlayerProps } from './variants/BaseAudioPlayer'
// export { VideoPlayer, type VideoPlayerProps } from './variants/VideoPlayer'
// export { AudioPlayer, type AudioPlayerProps } from './variants/AudioPlayer'
