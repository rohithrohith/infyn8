import { useShallow } from 'zustand/react/shallow'
import React from 'react'

import { useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { formatPlayerString } from '../../../video-player/strings'
import VideoPlayerButton from '../VideoPlayerButton'
import { formatDuration } from '../../../utilities/video-player/helpers'
import { useIsNarrowPlayer } from '../../../core/useIsNarrowPlayer'

const TimeDisplay = () => {

    const { timeDisplayType, actions, currentTime, duration } = useVideoPlayerStore( useShallow( ( state ) => ( {
        timeDisplayType: state.timeDisplayType,
        actions: state.actions,
        duration: state.videoDuration,
        currentTime: state.currentTime,
    } ) ) )

    const strings = useVideoPlayerStrings()
    const { toggleTimeDisplayType } = actions
    const isNarrow = useIsNarrowPlayer()

    const shownTime = formatDuration( timeDisplayType === 'inverted' ? currentTime - duration : currentTime )
    const totalTime = formatDuration( duration )

    return (
        <VideoPlayerButton
            variant="stretched"
            contentType="text"
            onClick={toggleTimeDisplayType}
            label={isNarrow ? shownTime : formatPlayerString( strings, 'timeDisplay', { current: shownTime, duration: totalTime } )}
            aria-label={formatPlayerString( strings, 'timeDisplayLabel', { time: shownTime, duration: totalTime } )}
        />
    )
}

export default TimeDisplay
