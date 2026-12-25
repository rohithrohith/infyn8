import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { formatPlayerString } from '../../../video-player/strings'
import VideoPlayerButton from '../VideoPlayerButton'
import { formatDuration } from '../../../utilities/video-player/helpers'
import { useIsNarrowPlayer } from '../../../core/useIsNarrowPlayer'
import { useIsBehindLiveEdge } from '../../../core/useIsBehindLiveEdge'

const TimeDisplay = () => {

    const { classes, timeDisplayType, actions, currentTime, duration, isLive } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        timeDisplayType: state.timeDisplayType,
        actions: state.actions,
        duration: state.videoDuration,
        currentTime: state.currentTime,
        isLive: state.isLive,
    } ) ) )

    const strings = useVideoPlayerStrings()
    const { toggleTimeDisplayType } = actions
    const isNarrow = useIsNarrowPlayer()
    const isBehindLive = useIsBehindLiveEdge()

    // A live stream has no duration to show or count down from: a live dot (grey while behind) and the current
    // time, and a click catches up to the live edge.
    if ( isLive ) {
        const liveTime = formatDuration( currentTime )
        return (
            <VideoPlayerButton
                variant="stretched"
                contentType="text"
                onClick={() => actions.seekToEnd( 'button' )}
                tooltip={strings.goToLive}
                shortcutAction="seekToEnd"
                aria-label={formatPlayerString( strings, isBehindLive ? 'timeDisplayBehindLiveLabel' : 'timeDisplayLiveLabel', { time: liveTime } )}
            >
                <span className={classes.timeDisplay.liveIndicator} data-behind={isBehindLive || undefined} aria-hidden="true" />
                {liveTime}
            </VideoPlayerButton>
        )
    }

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
