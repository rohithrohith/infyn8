import React, { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import TogglePlayButton from '../playback-controls/TogglePlayButton'
import VolumeController from '../playback-controls/VolumeController'
import VideoTimeDisplay from '../playback-controls/VideoTimeDisplay'
import ChaptersButton from '../playback-controls/ChaptersButton'
import SeekBackwardButton from '../playback-controls/SeekBackwardButton'
import SeekForwardButton from '../playback-controls/SeekForwardButton'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import { ControlDescriptor } from '../../../types/video-player/components.types'
import LayoutGroupRenderer from './LayoutGroupRenderer'
import { useRightControls } from './useRightControls'

const ControlBar = () => {
    const { classes, chapters = [], currentChapterIndex, layout } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        chapters: state.timelineChapters,
        currentChapterIndex: state.currentChapterIndex,
        layout: state.layout,
    } ) ) )

    // Top-level `controlsBar.enabled` hides both groups. Each side also has its own
    // `enabled`/`components` override, applied identically on both sides.
    const controlsBarEnabled = layout.controlsBar?.enabled !== false
    const leftGroupVisible = controlsBarEnabled && layout.controlsBar?.left?.enabled !== false
    const leftOverride = layout.controlsBar?.left?.components
    const rightGroupVisible = controlsBarEnabled && layout.controlsBar?.right?.enabled !== false
    const rightOverride = layout.controlsBar?.right?.components

    const isTouchDevice = useIsTouchDevice()
    const { bottom: rightControls, isNarrow } = useRightControls()

    // Each item owns its wrapper (or none), matching the DOM these controls rendered with
    // before this list was data-driven - some are grouped into a shared pill, some stand alone.
    const leftControls = useMemo<ControlDescriptor[]>( () => {
        const items: ControlDescriptor[] = [
            {
                id: 'play',
                render: () => <div className={classes.controlBtnsGroup}><TogglePlayButton /></div>,
            },
        ]

        // Seek buttons are mobile-only (feature 11c): keyboard shortcuts and seek-bar
        // scrubbing already cover desktop, so the descriptor is left out entirely
        // rather than rendering it empty. A narrow phone has no room for them either,
        // and double-tap seek (11d) covers the same action there.
        if ( isTouchDevice && !isNarrow )
            items.push( {
                id: 'seek',
                render: () => <div className={classes.controlBtnsGroup}><SeekBackwardButton /><SeekForwardButton /></div>,
            } )

        items.push(
            {
                id: 'volume',
                render: () => <div className={classes.controlBtnsGroup}><VolumeController /></div>,
            },
            {
                id: 'time',
                render: () => <div className={classes.controlBtnsGroup}><VideoTimeDisplay /></div>,
            },
        )

        const currentChapter = chapters[currentChapterIndex]
        if ( currentChapter )
            items.push( {
                id: 'chapters', render: () => <ChaptersButton />,
            } )

        return items
    }, [classes, chapters, currentChapterIndex, isTouchDevice, isNarrow] )


    return (
        <div className={isNarrow ? `${classes.controlBar} ${classes.controlBarNarrow}` : classes.controlBar}>
            {leftGroupVisible && (
                <div className={classes.controlsLeft}>
                    {leftOverride ? (
                        <LayoutGroupRenderer components={leftOverride} />
                    ) : (
                        leftControls.map( item => (
                            // Only the chapter title can absorb a squeeze (it ellipsizes); the rest keep their size.
                            <span key={item.id} style={item.id === 'chapters' ? { minWidth: 0 } : { flexShrink: 0 }}>{item.render()}</span>
                        ) )
                    )}
                </div>
            )}
            {rightGroupVisible && (
                <div className={classes.controlsRight}>
                    <div className={classes.controlBtnsGroup}>
                        {rightOverride ? (
                            <LayoutGroupRenderer components={rightOverride} />
                        ) : (
                            rightControls.map( item => (
                                <span key={item.id} style={{ flexShrink: 0 }}>{item.render()}</span>
                            ) )
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

export default ControlBar