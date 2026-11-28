import { useShallow } from 'zustand/react/shallow'
import React from 'react'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import { formatDuration } from '../../../utilities/video-player/helpers'
import { useIsNarrowPlayer } from '../../../core/useIsNarrowPlayer'

const VideoTimeDisplay = () => {

    const { timeDisplayType, actions, currentTime, duration } = useVideoPlayerStore( useShallow( ( state ) => ( {
        timeDisplayType: state.timeDisplayType,
        actions: state.actions,
        duration: state.videoDuration,
        currentTime: state.currentTime,
    } ) ) )

    const { toggleTimeDisplayType } = actions
    const isNarrow = useIsNarrowPlayer()

    const shownTime = formatDuration( timeDisplayType === 'inverted' ? currentTime - duration : currentTime )

    return (
        <VideoPlayerButton
            variant="stretched"
            contentType="text"
            onClick={toggleTimeDisplayType}
            label={isNarrow ? shownTime : `${shownTime} / ${formatDuration( duration )}`}
        />
    )
}

export default VideoTimeDisplay
