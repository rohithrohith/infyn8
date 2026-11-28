import React from 'react'
import { VideoPlayerControlsProps } from '../../../types/video-player/player.types'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { Pause, Play } from 'lucide-react'
import { ICONS } from '../../../constants/icons'
import TogglePlayButton from '../playback-controls/TogglePlayButton'
import ControlBar from './ControlBar'
import ControlsBarTop from './ControlsBarTop'
import Timeline from '../timeline/Timeline'
import InteractionArea from './InteractionArea'
import LayoutGroupRenderer from './LayoutGroupRenderer'
import TopRightControls from './TopRightControls'


const TimelineAndControls = () => {

    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const timelineLayout = useVideoPlayerStore( ( state ) => state.layout.timeline )

    const timelineVisible = timelineLayout?.enabled !== false

    return (
        <div className={classes.timelineAndControlBar}>
            <ControlsBarTop />
            {timelineVisible && ( timelineLayout?.component
                ? <LayoutGroupRenderer components={[timelineLayout.component]} />
                : <Timeline /> )}
            <ControlBar />
        </div>
    )
}



export default function Controls () {


    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const actions = useVideoPlayerStore( ( state ) => state.actions )
    const interactionAreaLayout = useVideoPlayerStore( ( state ) => state.layout.interactionArea )

    const { setControlsContainerRef, eventHandlers: { handlePointerEnter, handlePointerLeave } } = actions

    const interactionAreaVisible = interactionAreaLayout?.enabled !== false

    return (
        <div
            ref={setControlsContainerRef}
            onPointerEnter={handlePointerEnter}
            onPointerMove={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            className={classes.controlsContainer}
        >


            {/* Interaction area on the video player white space */}
            {interactionAreaVisible && ( interactionAreaLayout?.component
                ? <LayoutGroupRenderer components={[interactionAreaLayout.component]} />
                : <InteractionArea /> )}

            <TopRightControls />

            {/* Timeline and Control Bar */}
            <TimelineAndControls />
        </div>
    )
}
