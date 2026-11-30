import React from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import ControlBar from './ControlBar'
import ControlsBarTop from './ControlsBarTop'
import Timeline from '../timeline/Timeline'
import InteractionArea from './InteractionArea'
import TopRightControls from './TopRightControls'


const TimelineAndControls = () => {

    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const timelineVisible = useVideoPlayerStore( ( state ) => state.layout.timeline?.enabled !== false )

    return (
        <div className={classes.controls.timelineAndControlBar}>
            <ControlsBarTop />
            {timelineVisible && <Timeline />}
            <ControlBar />
        </div>
    )
}



export default function Controls () {


    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const actions = useVideoPlayerStore( ( state ) => state.actions )
    const interactionAreaVisible = useVideoPlayerStore( ( state ) => state.layout.interactionArea?.enabled !== false )

    const { setControlsContainerRef, eventHandlers: { handlePointerEnter, handlePointerLeave, handleControlsFocus } } = actions

    return (
        <div
            ref={setControlsContainerRef}
            onPointerEnter={handlePointerEnter}
            onPointerMove={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onFocus={handleControlsFocus}
            className={classes.controls.container}
        >


            {/* Interaction area on the video player white space */}
            {interactionAreaVisible && <InteractionArea />}

            <TopRightControls />

            {/* Timeline and Control Bar */}
            <TimelineAndControls />
        </div>
    )
}
