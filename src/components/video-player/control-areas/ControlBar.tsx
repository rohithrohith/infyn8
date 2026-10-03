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
import ChaptersList from '../chapters/ChaptersList'
import PiPToggle from '../playback-controls/PipToggle'
import SeekBackwardButton from '../playback-controls/SeekBackwardButton'
import SeekForwardButton from '../playback-controls/SeekForwardButton'
import VideoPlayerButton from '../VideoPlayerButton'
import ControlsOverflowMenu from './ControlsOverflowMenu'
import { useControlsOverflow } from '../../../core/useControlsOverflow'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import { ControlDescriptor } from '../../../types/video-player/components.types'
import LayoutGroupRenderer from './LayoutGroupRenderer'

const ControlBar = () => {
    const { classes, icons, areCaptionsAvailable, chapters = [], currentChapterIndex, previewConfig, actions, controlPriority, layout } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        icons: state.icons,
        areCaptionsAvailable: state.areCaptionsAvailable,
        chapters: state.timelineChapters,
        currentChapterIndex: state.currentChapterIndex,
        previewConfig: state.previewConfig,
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
                menuRow: {
                    kind: 'custom',
                    renderRow: ( closeMenu ) => (
                        <>
                            <SeekBackwardButton variant="menu" onSelect={closeMenu} />
                            <SeekForwardButton variant="menu" onSelect={closeMenu} />
                        </>
                    ),
                },
            } )

        items.push(
            {
                id: 'volume', priority: controlPriority.volume ?? 3,
                render: () => <div className={classes.controlBtnsGroup}><VolumeController /></div>,
                menuRow: { kind: 'custom', renderRow: () => <VolumeController /> },
            },
            {
                id: 'time', priority: controlPriority.time ?? 2,
                render: () => <div className={classes.controlBtnsGroup}><VideoTimeDisplay /></div>,
                menuRow: {
                    kind: 'action', icon: icons.time, label: 'Time display',
                    onSelect: () => actions.toggleTimeDisplayType(),
                },
            },
        )

        const currentChapter = chapters[currentChapterIndex]
        if ( currentChapter )
            items.push( {
                id: 'chapters', priority: controlPriority.chapters ?? 1, render: () => <ChaptersButton />,
                menuRow: {
                    kind: 'panel', icon: icons.chapters, label: 'Chapters',
                    renderPanel: ( _onBack, closeMenu ) => (
                        <ChaptersList
                            chapters={chapters}
                            currentChapterIndex={currentChapterIndex}
                            classes={classes.chaptersList}
                            previewConfig={previewConfig}
                            onChapterSelect={( chapter ) => {
                                actions.seekTo( chapter.startTime )
                                closeMenu()
                            }}
                        />
                    ),
                },
            } )

        return items
    }, [classes, icons, chapters, currentChapterIndex, previewConfig, actions, controlPriority, isTouchDevice] )

    // Right-side items are bare (no per-item wrapper) - they share one pill wrapper below,
    // same as before this list was data-driven.
    const rightControls = useMemo<ControlDescriptor[]>( () => {
        const items: ControlDescriptor[] = []
        if ( areCaptionsAvailable )
            items.push( {
                id: 'captions', priority: controlPriority.captions ?? 4, render: () => <CaptionsToggler />,
                menuRow: {
                    kind: 'panel', icon: icons.captions, label: 'Captions',
                    renderPanel: ( onBack ) => <CaptionsToggler variant="settings-menu" onNavigateBack={onBack} />,
                },
            } )
        items.push(
            {
                id: 'pip', priority: controlPriority.pip ?? 3, render: () => <PiPToggle />,
                menuRow: { kind: 'custom', renderRow: ( closeMenu ) => <PiPToggle variant="menu" onSelect={closeMenu} /> },
            },
            {
                id: 'playbackRate', priority: controlPriority.playbackRate ?? 2, render: () => <PlaybackRateController />,
                menuRow: {
                    kind: 'panel', icon: icons.playbackSpeed, label: 'Playback speed',
                    renderPanel: ( onBack ) => (
                        <>
                            <div className={classes.settings.menuHeader}>
                                <VideoPlayerButton onClick={onBack} className="buf-ren__popper-back-button">
                                    <div>
                                        {icons.arrowBack}
                                        Playback speed
                                    </div>
                                </VideoPlayerButton>
                            </div>
                            <div className={classes.settings.subMenu}>
                                <PlaybackRateController variant="menu" onNavigateBack={onBack} />
                            </div>
                        </>
                    ),
                },
            },
            {
                id: 'cast', priority: controlPriority.cast ?? 1, render: () => <CastToggle />,
                menuRow: { kind: 'custom', renderRow: ( closeMenu ) => <CastToggle variant="menu" onSelect={closeMenu} /> },
            },
            { id: 'settings', priority: 0, essential: true, render: () => <Settings /> },
            { id: 'fullscreen', priority: 0, essential: true, render: () => <FullscreenToggler /> },
        )
        return items
    }, [areCaptionsAvailable, classes, icons, controlPriority] )

    const leftGroupRef = useRef<HTMLDivElement | null>( null )
    const { visibleItems: visibleLeftItems, overflowItems: overflowLeftItems, itemRef: leftItemRef, moreButtonRef: leftMoreButtonRef } = useControlsOverflow( leftGroupRef, leftControls )

    const rightGroupRef = useRef<HTMLDivElement | null>( null )
    const { visibleItems: visibleRightItems, overflowItems: overflowRightItems, itemRef: rightItemRef, moreButtonRef: rightMoreButtonRef } = useControlsOverflow( rightGroupRef, rightControls )

    return (
        <div className={classes.controlBar}>
            {leftGroupVisible && (
                <div className={classes.controlsLeft} ref={leftGroupRef}>
                    {leftOverride ? (
                        <LayoutGroupRenderer components={leftOverride} />
                    ) : (
                        <>
                            {visibleLeftItems.map( item => (
                                <span key={item.id} ref={leftItemRef( item.id )} style={{ flexShrink: 0 }}>{item.render()}</span>
                            ) )}
                            {overflowLeftItems.length > 0 && (
                                <div className={classes.controlBtnsGroup}>
                                    <ControlsOverflowMenu overflowItems={overflowLeftItems} moreButtonRef={leftMoreButtonRef} />
                                </div>
                            )}
                        </>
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
                                {visibleRightItems.map( item => (
                                    <span key={item.id} ref={rightItemRef( item.id )} style={{ flexShrink: 0 }}>{item.render()}</span>
                                ) )}
                                <ControlsOverflowMenu overflowItems={overflowRightItems} moreButtonRef={rightMoreButtonRef} />
                            </>
                        )}
                    </div>
                </div>
            )}
        </div >
    )
}

export default ControlBar