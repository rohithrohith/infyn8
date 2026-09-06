import React, { useMemo, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import FullscreenToggler from '../playback-controls/FullscreenToggler'
import PlaybackRateController from '../playback-controls/PlaybackRateController'
import TogglePlayButton from '../playback-controls/TogglePlayButton'
import VolumeController from '../playback-controls/VolumeController'
import CaptionsToggler from '../playback-controls/CaptionsToggler'
import Settings from '../playback-controls/Settings'
import VideoTimeDisplay from '../playback-controls/VideoTimeDisplay'
import CastToggle from '../playback-controls/CastToggle'
import ChaptersButton from '../playback-controls/ChaptersButton'
import PiPToggle from '../playback-controls/PipToggle'
import SeekBackwardButton from '../playback-controls/SeekBackwardButton'
import SeekForwardButton from '../playback-controls/SeekForwardButton'
import ControlsOverflowMenu from './ControlsOverflowMenu'
import { useControlsOverflow } from '../../../core/useControlsOverflow'
import { ControlDescriptor } from '../../../types/video-player/components.types'

const ControlBar = () => {
    const { classes, areCaptionsAvailable } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        areCaptionsAvailable: state.areCaptionsAvailable,
    } ) ) )

    // Each item owns its wrapper (or none), matching the DOM these controls rendered with
    // before this list was data-driven - some are grouped into a shared pill, some stand alone.
    const leftControls = useMemo<ControlDescriptor[]>( () => [
        { id: 'play', priority: 0, essential: true, render: () => (
            <div className={classes.controlBtnsGroup}><TogglePlayButton /></div>
        ) },
        { id: 'seek', priority: 1, render: () => (
            <div className={classes.controlBtnsGroup}><SeekBackwardButton /><SeekForwardButton /></div>
        ) },
        { id: 'volume', priority: 2, render: () => (
            <div className={classes.controlBtnsGroup}><VolumeController /></div>
        ) },
        { id: 'time', priority: 3, render: () => (
            <div className={classes.controlBtnsGroup}><VideoTimeDisplay /></div>
        ) },
        { id: 'chapters', priority: 4, render: () => <ChaptersButton /> },
    ], [classes.controlBtnsGroup] )

    // Right-side items are bare (no per-item wrapper) - they share one pill wrapper below,
    // same as before this list was data-driven.
    const rightControls = useMemo<ControlDescriptor[]>( () => {
        const items: ControlDescriptor[] = []
        if ( areCaptionsAvailable )
            items.push( { id: 'captions', priority: 4, render: () => <CaptionsToggler /> } )
        items.push(
            { id: 'pip', priority: 3, render: () => <PiPToggle /> },
            { id: 'playbackRate', priority: 2, render: () => <PlaybackRateController /> },
            { id: 'cast', priority: 1, render: () => <CastToggle /> },
            { id: 'settings', priority: 0, essential: true, render: () => <Settings /> },
            { id: 'fullscreen', priority: 0, essential: true, render: () => <FullscreenToggler /> },
        )
        return items
    }, [areCaptionsAvailable] )

    const rightGroupRef = useRef<HTMLDivElement | null>( null )
    const { visibleItems: visibleRightItems, overflowItems: overflowRightItems, itemRef, moreButtonRef } = useControlsOverflow( rightGroupRef, rightControls )

    return (
        <div className={classes.controlBar}>
            <div className={classes.controlsLeft}>
                {leftControls.map( item => <React.Fragment key={item.id}>{item.render()}</React.Fragment> )}
            </div>
            <div className={classes.controlsRight} ref={rightGroupRef}>
                <div className={classes.controlBtnsGroup}>
                    {visibleRightItems.map( item => (
                        <span key={item.id} ref={itemRef( item.id )}>{item.render()}</span>
                    ) )}
                    <ControlsOverflowMenu overflowItems={overflowRightItems} moreButtonRef={moreButtonRef} />
                </div>
            </div>
        </div >
    )
}

export default ControlBar