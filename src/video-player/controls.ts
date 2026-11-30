// The built-in controls as public building blocks. Each one reads and drives the player it renders in,
// so it must be inside a `VideoPlayer` (in its `children`, or a component rendered there); outside one it throws.
// The internal components take extra props (menu variants for SettingsMenu); these types leave them out.
import type { FC } from 'react'

import PlayButtonControl from '../components/video-player/playback-controls/PlayButton'
import SeekButtonControl from '../components/video-player/playback-controls/SeekButton'
import VolumeControlControl from '../components/video-player/playback-controls/VolumeControl'
import TimeDisplayControl from '../components/video-player/playback-controls/TimeDisplay'
import TimelineControl from '../components/video-player/timeline/Timeline'
import ChaptersMenuControl from '../components/video-player/playback-controls/ChaptersMenu'
import CaptionsButtonControl from '../components/video-player/playback-controls/CaptionsButton'
import PlaybackRateMenuControl from '../components/video-player/playback-controls/PlaybackRateMenu'
import QualityMenuControl from '../components/video-player/playback-controls/QualityMenu'
import PiPButtonControl from '../components/video-player/playback-controls/PiPButton'
import CastButtonControl from '../components/video-player/playback-controls/CastButton'
import SettingsMenuControl from '../components/video-player/playback-controls/SettingsMenu'
import FullscreenButtonControl from '../components/video-player/playback-controls/FullscreenButton'

export { default as VideoPlayerButton } from '../components/video-player/VideoPlayerButton'
export type { VideoPlayerButtonProps } from '../types/video-player/components.types'

/** Props of {@link SeekButton}. */
export interface SeekButtonProps {
    /** Which way one press seeks, by the player's `seekStep`. */
    direction: 'forward' | 'backward'
}

/** Plays or pauses. Shows the `togglePlay` shortcut in its tooltip. */
export const PlayButton: FC = PlayButtonControl

/** Seeks `seekStep` seconds forward or backward. Renders nothing when `options.seekPlus10`/`seekMinus10` is `false`. */
export const SeekButton: FC<SeekButtonProps> = SeekButtonControl

/** Mute button with a volume slider that opens on hover or focus. */
export const VolumeControl: FC = VolumeControlControl

/** Current time and duration; clicking switches to the remaining time. Shows only the current time while the player is narrow. */
export const TimeDisplay: FC = TimeDisplayControl

/** The seek bar, with chapters, timeline events, buffered range and the hover preview. Stretches to its container's width. */
export const Timeline: FC = TimelineControl

/** The current chapter's title; opens the chapters list. Renders nothing while there's no current chapter. */
export const ChaptersMenu: FC = ChaptersMenuControl

/** Turns captions on or off. Renders nothing while the video has no caption tracks. */
export const CaptionsButton: FC = CaptionsButtonControl

/** Opens the playback speed menu. */
export const PlaybackRateMenu: FC = PlaybackRateMenuControl

/** Opens the quality menu. Renders nothing until an HLS source lists its quality levels. */
export const QualityMenu: FC = QualityMenuControl

/** Enters or leaves picture-in-picture. Renders nothing where the browser doesn't support it. */
export const PiPButton: FC = PiPButtonControl

/** Starts a Cast session. Renders nothing unless the player has `cast` enabled. */
export const CastButton: FC = CastButtonControl

/** The settings menu: playback speed, captions (and their style) and quality. */
export const SettingsMenu: FC = SettingsMenuControl

/** Enters or leaves fullscreen. Fullscreen covers the whole player, so custom controls in its `children` stay visible. */
export const FullscreenButton: FC = FullscreenButtonControl
