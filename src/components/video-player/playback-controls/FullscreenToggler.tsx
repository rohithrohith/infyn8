import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'

export default function FullscreenToggler () {

    const { icons, actions, isInFullscreen } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        isInFullscreen: state.isInFullscreenMode,
        actions: state.actions,
    } ) ) )

    const { toggleFullScreen } = actions

    const shortcut = useKeyBindingLabel( 'toggleFullscreen' )
    const label = isInFullscreen ? strings.exitFullscreen : strings.enterFullscreen

    return (
        <VideoPlayerButton
            variant="stretched"
            onClick={() => toggleFullScreen()}
            icon={isInFullscreen ? icons.exitFullscreen : icons.enterFullscreen}
            aria-label={label}
            tooltip={label}
            shortcuts={[[shortcut]]}
        />
    )
}
