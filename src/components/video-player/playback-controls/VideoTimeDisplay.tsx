import { useShallow } from 'zustand/react/shallow'
import React from 'react'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import { formatDuration } from '../../../utilities/video-player/helpers'

const VideoTimeDisplay = () => {

    const { timeDisplayType, actions, currentTime, duration } = useVideoPlayerStore( useShallow( ( state ) => ( {
        timeDisplayType: state.timeDisplayType,
        actions: state.actions,
        duration: state.videoDuration,
        currentTime: state.currentTime,
    } ) ) )

    const { toggleTimeDisplayType } = actions

    return (
        <VideoPlayerButton
            variant="stretched"
            contentType="text"
            onClick={toggleTimeDisplayType}
            label={`${formatDuration( timeDisplayType === 'inverted' ? currentTime - duration : currentTime )} / ${formatDuration( duration )}`}
        />
    )
}

export default VideoTimeDisplay
