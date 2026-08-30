import React from 'react'
import { VideoPlayerControlsProps } from '../../../types/video-player/player.types'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { Pause, Play } from 'lucide-react'
import { ICONS } from '../../../constants/icons'
import TogglePlayButton from '../playback-controls/TogglePlayButton'
import ControlBar from './ControlBar'
import Timeline from '../timeline/Timeline'
import InteractionArea from './InteractionArea'


const TimelineAndControls = () => {

    const classes = useVideoPlayerStore( ( state ) => state.classes )

    return (
        <div className={classes.timelineAndControlBar}>
            <Timeline />
            <ControlBar />
        </div>
    )
}



export default function Controls () {


    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const actions = useVideoPlayerStore( ( state ) => state.actions )

    const { setControlsContainerRef, eventHandlers: { handlePointerEnter, handlePointerLeave } } = actions


    return (
        <div
            ref={setControlsContainerRef}
            onPointerEnter={handlePointerEnter}
            onPointerMove={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            className={classes.controlsContainer}
        >


            {/* Interaction area on the video player white space */}
            <InteractionArea />

            {/* Timeline and Control Bar */}
            <TimelineAndControls />
        </div>
    )
}
