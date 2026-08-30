import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function FullscreenToggler () {

    const { icons, actions, isInFullscreen } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        isInFullscreen: state.isInFullscreenMode,
        actions: state.actions,
    } ) ) )

    const { toggleFullScreen } = actions

    return (
        <VideoPlayerButton
            variant="stretched"
            onClick={() => toggleFullScreen()}
            icon={isInFullscreen ? icons.exitFullscreen : icons.enterFullscreen}
        />
    )
}
