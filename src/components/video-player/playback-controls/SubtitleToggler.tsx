import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function SubtitleToggler () {

    const { icons, actions, areCaptionsEnabled } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        areCaptionsEnabled: state.areCaptionsEnabled,
        actions: state.actions,
    } ) ) )

    // const { setIsSubtitleEnabled,toggleSubtitle,setSubtitle } = actions

    return (
        <VideoPlayerButton
            icon={icons.exitFullscreen}
        />
    )
}
