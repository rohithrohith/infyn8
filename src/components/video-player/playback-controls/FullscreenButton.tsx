import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function FullscreenButton () {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const { actions, isInFullscreen } = useVideoPlayerStore( useShallow( ( state ) => ( {
        isInFullscreen: state.isInFullscreenMode,
        actions: state.actions,
    } ) ) )

    const { toggleFullScreen } = actions

    const label = isInFullscreen ? strings.exitFullscreen : strings.enterFullscreen

    return (
        <VideoPlayerButton
            variant="stretched"
            onClick={() => toggleFullScreen()}
            icon={isInFullscreen ? icons.exitFullscreen : icons.enterFullscreen}
            aria-label={label}
            tooltip={label}
            shortcutAction="toggleFullscreen"
        />
    )
}
