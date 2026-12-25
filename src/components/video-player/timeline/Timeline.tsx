import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { EMPTY_ARRAY } from '../../../constants/defaults'
import { useEffect, type CSSProperties } from 'react'
import TimelinePreviewContainer from './TimelinePreviewContainer'
import { combineClasses } from '../../../utilities/mergers'
import { formatClockTime } from '../../../utilities/video-player/helpers'
import { formatPlayerString } from '../../../video-player/strings'

const Timeline = () => {
    const strings = useVideoPlayerStrings()
    const {
        classes,
        timelineEvents = EMPTY_ARRAY,
        timelineChapters = EMPTY_ARRAY,
        duration,
        isLive,
        timelinePointerMetadata,
        highlightedEventId,
        previewConfig,
        actions
    } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        timelineChapters: state.timelineChapters,
        timelineEvents: state.timelineEvents,
        duration: state.duration,
        isLive: state.isLive,
        timelinePointerMetadata: state.timelinePointerMetadata,
        highlightedEventId: state.highlightedEventId,
        previewConfig: state.previewConfig,
        actions: state.actions
    } ) ) )

    // Whole seconds: the slider's value only needs to change once a second, not on every timeupdate.
    const currentSecond = useVideoPlayerStore( ( state ) => Math.floor( state.currentTime ) )

    const { eventHandlers, setTimelineContainerRef } = actions
    // Unknown until the metadata is in: nothing can be placed on the timeline yet.
    const hasDuration = !!duration && isFinite( duration )
    const videoDuration = hasDuration ? duration : 1
    const knownDuration = duration && isFinite( duration ) ? Math.floor( duration ) : 0
    const sliderValue = Math.min( currentSecond, knownDuration )

    // Global window pointer listeners for drag/scrubbing
    useEffect( () => {
        document.addEventListener( 'pointercancel', eventHandlers.handlePointerUp )
        document.addEventListener( 'pointerup', eventHandlers.handlePointerUp )
        document.addEventListener( 'pointermove', eventHandlers.handlePointerMove )
        document.addEventListener( 'touchmove', eventHandlers.handlePointerMove, { passive: false } )

        return () => {
            document.removeEventListener( 'pointercancel', eventHandlers.handlePointerUp )
            document.removeEventListener( 'pointerup', eventHandlers.handlePointerUp )
            document.removeEventListener( 'pointermove', eventHandlers.handlePointerMove )
            document.removeEventListener( 'touchmove', eventHandlers.handlePointerMove )
        }
    }, [eventHandlers] )

    // A live stream has no end to seek against. Checked here rather than in Controls, so custom layouts hide it too.
    if ( isLive ) return null

    return (
        <div
            className={classes.timeline.root}
            onPointerMove={eventHandlers.handlePointerMoveOnTimeline}
            ref={setTimelineContainerRef}
        >
            <div
                tabIndex={0}
                role="slider"
                aria-label={strings.seekSlider}
                aria-valuemin={0}
                aria-valuemax={knownDuration}
                aria-valuenow={sliderValue}
                aria-valuetext={formatPlayerString( strings, 'seekSliderValue', { current: formatClockTime( sliderValue ), duration: formatClockTime( knownDuration ) } )}
                onPointerDown={eventHandlers.handleMouseDownOnTimeline}
                className={classes.timeline.wrapper}
            >

                {hasDuration && <TimelinePreviewContainer {...previewConfig} />}

                {hasDuration && timelineEvents.map( evt => {
                    return (
                        <div
                            style={{ left: `${evt.startTime * 100 / videoDuration}%` }}
                            className={classes.timeline.eventMarker}
                            key={evt.id}
                            data-event-id={evt.id}
                            data-highlighted={evt.id === highlightedEventId || undefined}
                        />
                    )
                } )}

                <div style={{ left: `${timelinePointerMetadata.percent * 100}%` }} className="hover-pointer" />

                <div className={classes.timeline.timelineChapters}>
                    {timelineChapters.length > 0 && timelineChapters.map( ( chapter, idx ) => {
                        const chapterWidthPct = ( ( chapter.endTime - chapter.startTime ) / videoDuration ) * 100

                        return (
                            <div
                                key={chapter.id}
                                className={classes.timeline.chapterContainer}
                                style={{
                                    width: idx === 0
                                        ? `${chapterWidthPct}%`
                                        : `calc(${chapterWidthPct}% - var(--infyn8-timeline-chapter-gap, 4px))`,
                                    position: 'relative',
                                    '--infyn8-internal-chapter-start-seconds': chapter.startTime ?? 0,
                                    '--infyn8-internal-chapter-end-seconds': chapter.endTime || videoDuration,
                                } as CSSProperties}
                            >
                                <div className={combineClasses( classes.timeline.chapterBlock, chapter.className, chapter.playable === false && classes.timeline.chapterLocked )}>
                                    <div className={classes.timeline.buffer} />
                                    <div className={classes.timeline.progress} />
                                </div>
                            </div>
                        )
                    } )}

                    {timelineChapters.length === 0 && (
                        <div
                            className={classes.timeline.chapterContainer}
                            style={{
                                width: '100%',
                                position: 'relative',
                                '--infyn8-internal-chapter-start-seconds': 0,
                                '--infyn8-internal-chapter-end-seconds': videoDuration,
                            } as CSSProperties}
                        >
                            <div className={classes.timeline.chapterBlock}>
                                <div className={classes.timeline.buffer} />
                                <div className={classes.timeline.progress} />
                            </div>
                        </div>
                    )}
                </div>

                {/* Global Absolute Playhead Marker (Thumb) */}
                {hasDuration && (
                    <div className={classes.timeline.currentTimeMarker} />
                )}
            </div>
        </div>
    )
}

export default Timeline