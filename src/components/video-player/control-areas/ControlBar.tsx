import React, { useEffect, useMemo, useRef, useState } from 'react'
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
import VideoPlayerButton from '../VideoPlayerButton'
import { useControlsOverflow } from '../../../core/useControlsOverflow'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import { ControlDescriptor } from '../../../types/video-player/components.types'
import LayoutGroupRenderer from './LayoutGroupRenderer'

const ControlBar = () => {
    const { classes, icons, areCaptionsAvailable, chapters = [], currentChapterIndex, actions, controlPriority, layout } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        icons: state.icons,
        areCaptionsAvailable: state.areCaptionsAvailable,
        chapters: state.timelineChapters,
        currentChapterIndex: state.currentChapterIndex,
        actions: state.actions,
        controlPriority: state.controlPriority,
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

    // Each item owns its wrapper (or none), matching the DOM these controls rendered with
    // before this list was data-driven - some are grouped into a shared pill, some stand alone.
    // Priorities collapse lowest-first: chapters duplicates the chapters overlay and a long
    // title costs the most space, so it goes first; seek stays visible longest.
    const leftControls = useMemo<ControlDescriptor[]>( () => {
        const items: ControlDescriptor[] = [
            {
                id: 'play', priority: 0, essential: true,
                render: () => <div className={classes.controlBtnsGroup}><TogglePlayButton /></div>,
            },
        ]

        // Seek buttons are mobile-only (feature 11c): keyboard shortcuts and seek-bar
        // scrubbing already cover desktop, so the descriptor is left out of the
        // overflow candidate set entirely rather than rendering it empty.
        if ( isTouchDevice )
            items.push( {
                id: 'seek', priority: controlPriority.seek ?? 4,
                render: () => <div className={classes.controlBtnsGroup}><SeekBackwardButton /><SeekForwardButton /></div>,
            } )

        items.push(
            {
                id: 'volume', priority: controlPriority.volume ?? 3,
                render: () => <div className={classes.controlBtnsGroup}><VolumeController /></div>,
            },
            {
                id: 'time', priority: controlPriority.time ?? 2,
                render: () => <div className={classes.controlBtnsGroup}><VideoTimeDisplay /></div>,
            },
        )

        const currentChapter = chapters[currentChapterIndex]
        if ( currentChapter )
            items.push( {
                id: 'chapters', priority: controlPriority.chapters ?? 1, render: () => <ChaptersButton />,
            } )

        return items
    }, [classes, chapters, currentChapterIndex, controlPriority, isTouchDevice] )

    // Right-side items are bare (no per-item wrapper) - they share one pill wrapper below,
    // same as before this list was data-driven.
    const rightControls = useMemo<ControlDescriptor[]>( () => {
        const items: ControlDescriptor[] = []
        if ( areCaptionsAvailable )
            items.push( {
                id: 'captions', priority: controlPriority.captions ?? 4, render: () => <CaptionsToggler />,
            } )
        items.push(
            {
                id: 'pip', priority: controlPriority.pip ?? 3, render: () => <PiPToggle />,
            },
            {
                id: 'playbackRate', priority: controlPriority.playbackRate ?? 2, render: () => <PlaybackRateController />,
            },
            {
                id: 'cast', priority: controlPriority.cast ?? 1, render: () => <CastToggle />,
            },
            { id: 'settings', priority: 0, essential: true, render: () => <Settings /> },
            { id: 'fullscreen', priority: 0, essential: true, render: () => <FullscreenToggler /> },
        )
        return items
    }, [areCaptionsAvailable, controlPriority] )

    const leftGroupRef = useRef<HTMLDivElement | null>( null )
    const { visibleItems: visibleLeftItems, itemRef: leftItemRef } = useControlsOverflow( leftGroupRef, leftControls )

    const rightGroupRef = useRef<HTMLDivElement | null>( null )
    const { visibleItems: visibleRightItems, overflowItems: overflowRightItems, itemRef: rightItemRef, moreButtonRef: rightMoreButtonRef } = useControlsOverflow( rightGroupRef, rightControls, { reserveForExpansion: true } )

    // Tracks whether the user has asked the right group's "more" toggle to expand.
    const [requestedExpand, setRequestedExpand] = useState( false )
    const overflowIsEmpty = overflowRightItems.length === 0

    // React's "adjust state while rendering" pattern (not an effect, so no setState-in-effect
    // risk): the moment overflow resolves to zero, drop the stale expand request immediately
    // instead of carrying it forward - otherwise a later resize that overflows again would
    // silently reopen without a click (part of F-18).
    const [wasOverflowEmpty, setWasOverflowEmpty] = useState( overflowIsEmpty )
    if ( overflowIsEmpty !== wasOverflowEmpty ) {
        setWasOverflowEmpty( overflowIsEmpty )
        if ( overflowIsEmpty ) setRequestedExpand( false )
    }

    // The group can only actually be expanded while there's something to expand into -
    // this is what makes the toggle disappearing (nothing left to collapse) and the expand
    // request being dropped happen together, instead of the toggle's unmount racing ahead
    // of a separate reset.
    const isRightGroupExpanded = requestedExpand && !overflowIsEmpty
    const handleToggleRightGroupExpanded = () => setRequestedExpand( expanded => !expanded )

    // Synchronizes the shared popper-open counter with the derived state above - covering
    // every way it can change (a click, or overflow resolving to zero) with one rule, rather
    // than pairing ad-hoc open/close calls at each call site and missing one (the rest of F-18).
    const openedPopperRef = useRef( false )
    useEffect( () => {
        if ( isRightGroupExpanded && !openedPopperRef.current ) {
            openedPopperRef.current = true
            actions.registerPopperOpen()
        } else if ( !isRightGroupExpanded && openedPopperRef.current ) {
            openedPopperRef.current = false
            actions.registerPopperClose()
        }
    }, [isRightGroupExpanded, actions] )

    return (
        <div className={classes.controlBar}>
            {leftGroupVisible && (
                <div className={classes.controlsLeft} ref={leftGroupRef}>
                    {leftOverride ? (
                        <LayoutGroupRenderer components={leftOverride} />
                    ) : (
                        visibleLeftItems.map( item => (
                            <span key={item.id} ref={leftItemRef( item.id )} style={{ flexShrink: 0 }}>{item.render()}</span>
                        ) )
                    )}
                </div>
            )}
            {rightGroupVisible && (
                <div className={classes.controlsRight} ref={rightGroupRef}>
                    <div className={classes.controlBtnsGroup}>
                        {rightOverride ? (
                            <LayoutGroupRenderer components={rightOverride} />
                        ) : (
                            <>
                                {overflowRightItems.length > 0 && (
                                    <VideoPlayerButton
                                        ref={rightMoreButtonRef}
                                        variant="stretched"
                                        icon={isRightGroupExpanded ? icons.chevronRight : icons.more}
                                        tooltip={isRightGroupExpanded ? 'Fewer options' : 'More options'}
                                        onClick={handleToggleRightGroupExpanded}
                                    />
                                )}
                                {isRightGroupExpanded && overflowRightItems.map( item => (
                                    <span key={item.id} style={{ flexShrink: 0 }}>{item.render()}</span>
                                ) )}
                                {visibleRightItems.map( item => (
                                    <span key={item.id} ref={rightItemRef( item.id )} style={{ flexShrink: 0 }}>{item.render()}</span>
                                ) )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div >
    )
}

export default ControlBar