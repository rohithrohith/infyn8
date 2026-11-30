import { useMemo, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import PlayButton from '../playback-controls/PlayButton'
import SeekButton from '../playback-controls/SeekButton'
import VolumeControl from '../playback-controls/VolumeControl'
import TimeDisplay from '../playback-controls/TimeDisplay'
import ChaptersMenu from '../playback-controls/ChaptersMenu'
import CaptionsButton from '../playback-controls/CaptionsButton'
import PlaybackRateMenu from '../playback-controls/PlaybackRateMenu'
import QualityMenu from '../playback-controls/QualityMenu'
import PiPButton from '../playback-controls/PiPButton'
import CastButton from '../playback-controls/CastButton'
import SettingsMenu from '../playback-controls/SettingsMenu'
import FullscreenButton from '../playback-controls/FullscreenButton'
import type { ControlId } from '../../../video-player/layout'

/** Each built-in control, or `null` where it doesn't apply to this player or device (so a layout listing it renders nothing). */
export function useBuiltInControls (): Record<ControlId, ReactNode> {
    const { hasCurrentChapter, areCaptionsAvailable, castEnabled, hasQualityLevels } = useVideoPlayerStore( useShallow( ( state ) => ( {
        hasCurrentChapter: !!state.timelineChapters?.[state.currentChapterIndex],
        areCaptionsAvailable: state.areCaptionsAvailable,
        castEnabled: state.castEnabled,
        hasQualityLevels: state.qualityLevels.length > 0,
    } ) ) )

    // Seek buttons are mobile-only (feature 11c): keyboard shortcuts and seek-bar scrubbing
    // already cover desktop.
    const isTouchDevice = useIsTouchDevice()

    return useMemo( () => ( {
        play: <PlayButton />,
        seekBackward: isTouchDevice ? <SeekButton direction="backward" /> : null,
        seekForward: isTouchDevice ? <SeekButton direction="forward" /> : null,
        volume: <VolumeControl />,
        time: <TimeDisplay />,
        chapters: hasCurrentChapter ? <ChaptersMenu /> : null,
        captions: areCaptionsAvailable ? <CaptionsButton /> : null,
        playbackRate: <PlaybackRateMenu />,
        quality: hasQualityLevels ? <QualityMenu /> : null,
        pip: <PiPButton />,
        cast: castEnabled ? <CastButton /> : null,
        settings: <SettingsMenu />,
        fullscreen: <FullscreenButton />,
    } ), [isTouchDevice, hasCurrentChapter, areCaptionsAvailable, castEnabled, hasQualityLevels] )
}
