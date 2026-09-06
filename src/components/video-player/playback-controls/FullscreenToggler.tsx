import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function FullscreenToggler () {

    const { icons, actions, isInFullscreen } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        isInFullscreen: state.isInFullscreenMode,
        actions: state.actions,
    } ) ) )

    const { toggleFullScreen } = actions

    const shortcut = useKeyBindingLabel( 'toggleFullscreen' )

    return (
        <VideoPlayerButton
            variant="stretched"
            onClick={() => toggleFullScreen()}
            icon={isInFullscreen ? icons.exitFullscreen : icons.enterFullscreen}
            tooltip={isInFullscreen ? "Exit fullscreen" : "Fullscreen"}
            shortcuts={[[shortcut]]}
        />
    )
}
