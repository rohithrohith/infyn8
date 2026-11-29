import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties } from "react"
import { useShallow } from 'zustand/react/shallow'

import type { VideoPlayerProps } from "../../types/video-player/player.types"

import { useVideoPlayerStore as useStore, useVideoPlayerStoreInstance, VideoPlayerProvider } from '../../contexts/VideoPlayerContext'
import { bindMediaEvents } from '../../video-player/bindings/mediaEvents'
import { bindEventHandlerProps, isEventHandlerProp } from '../../video-player/bindings/eventProps'
import { bindKeyboardScope } from '../../video-player/keyboard/scope'
import { mergeVideoPlayerCssClasses } from '../../utilities/mergers'
import { getPlayerConfig, subscribePlayerConfig } from '../playerConfig'
import { useIsNarrowPlayer } from '../useIsNarrowPlayer'
import { useIsTouchDevice } from '../useIsTouchDevice'

import Controls from '../../components/video-player/control-areas/Controls'
import ShortcutsOverlay from '../../components/video-player/overlays/ShortcutsOverlay'
import { EMPTY_ARRAY, EMPTY_OBJECT } from '../../constants/defaults'
import { isStructurallyEqual } from '../../shared/utils/equal'
import { useStableValue } from './useStableValue'

function VideoPlayerInner ( props: VideoPlayerProps ) {

    const {
        src,
        poster,
        classes: classesProp,
        controls = true,
        children,
        panel,
        tracks: tracksProp = EMPTY_ARRAY,
        timelineData: timelineDataProp = EMPTY_OBJECT as NonNullable<typeof props.timelineData>,
        options: optionsProp,
        editOptions: editOptionsProp,
        defaults: defaultsProp,
        keyboard: keyboardProp,
        seekStep,
        preview: previewProp,
        controlPositions: controlPositionsProp,
        narrowBreakpoint,
        controlsHideDelay,
        cast,
        layout: layoutProp,
        logger: loggerProp,
        ref,
        ...extraProps
    } = props

    // Inline object props (`timelineData={{ chapters }}`, `options={{ ... }}`) are new every render; keep the last equal one.
    const timelineData = useStableValue( timelineDataProp, isStructurallyEqual )
    const tracks = useStableValue( tracksProp, isStructurallyEqual )
    const keyboard = useStableValue( keyboardProp, isStructurallyEqual )
    const classesValue = useStableValue( classesProp, isStructurallyEqual )
    const options = useStableValue( optionsProp, isStructurallyEqual )
    const editOptions = useStableValue( editOptionsProp, isStructurallyEqual )
    const defaults = useStableValue( defaultsProp, isStructurallyEqual )
    const preview = useStableValue( previewProp, isStructurallyEqual )
    const controlPositions = useStableValue( controlPositionsProp, isStructurallyEqual )
    const layout = useStableValue( layoutProp, isStructurallyEqual )
    const logger = useStableValue( loggerProp, isStructurallyEqual )

    // configurePlayer() after mount re-renders with the new config; props still win in syncProps.
    const config = useSyncExternalStore( subscribePlayerConfig, getPlayerConfig, getPlayerConfig )
    // The root's classes are needed on the first render, before syncProps has run.
    const classes = useMemo( () => mergeVideoPlayerCssClasses( classesValue, config.classes ), [classesValue, config] )

    // Event handler props (onTimeUpdate, onChapterChange, custom ones) go through the emitter, never onto <video>.
    const videoProps = Object.fromEntries( Object.entries( extraProps ).filter( ( [name] ) => !isEventHandlerProp( name ) ) )

    const {
        setVideoContainerRef: setContainerElement,
        setVideoPlayerRef: setVideoElement,
        eventHandlers: { syncVideoTracks },
        initHls,
        destroyHls,
        loadChaptersFromArray,
        loadTimelineEvents,
        syncProps,
        clearTimers,
    } = useStore( ( state ) => state.actions )

    const store = useVideoPlayerStoreInstance()

    useImperativeHandle( ref, () => store.instance, [store] )

    // Read by the emitter subscription at fire time, so new inline handlers never re-subscribe.
    const propsRef = useRef( props )
    useLayoutEffect( () => {
        propsRef.current = props
    } )

    useLayoutEffect( () => bindEventHandlerProps( store.emitter, () => propsRef.current ), [store] )
    const videoElement = useStore( state => state.videoElement )
    const containerElement = useStore( state => state.videoContainerRef )
    const captionCssVars = useStore( state => state.captionCssVars )

    // Public styling API: present = true, absent = false. Dragging a timeline event scrubs too, so it counts as seeking.
    const mediaState = useStore( useShallow( ( state ) => ( {
        paused: state.isPaused,
        playing: state.isPlaying,
        buffering: state.isBuffering,
        ended: state.showReplayBtn,
        seeking: state.isSeeking || state.draggingTime !== null,
        fullscreen: state.isInFullscreenMode,
        pip: state.isPiPActive,
        captions: state.areCaptionsEnabled,
        error: Boolean( state.error ),
        controlsVisible: state.controlsVisible,
        popperOpen: state.openPopperCount > 0,
    } ) ) )
    const isTouch = useIsTouchDevice()
    const isNarrow = useIsNarrowPlayer()

    // <track> ids must be unique on the page, so they come from useId rather than the consumer's track data.
    const trackIdPrefix = useId()

    const hasTracksProp = Array.isArray( tracks ) && tracks.length > 0

    useEffect( () => {
        if ( !videoElement || !src ) return

        initHls( videoElement, src )
        return destroyHls
    }, [videoElement, src] )

    useEffect( () => {
        if ( !videoElement || !containerElement ) return

        return bindMediaEvents( {
            video: videoElement,
            container: containerElement,
            store,
            emitter: store.emitter,
            logger: store.logger,
        } )
    }, [videoElement, containerElement] )

    useEffect( () => {
        if ( !containerElement ) return

        return bindKeyboardScope( {
            container: containerElement,
            getScope: () => store.getState().keyboard.scope,
            handle: ( event ) => store.getState().actions.handleKeyDown( event ),
        } )
    }, [containerElement, store] )

    // The one prop -> store sync. Every value is re-derived, so removing a prop falls back to configurePlayer().
    useEffect( () => {
        syncProps( config, {
            classes: classesValue, options, editOptions, defaults, keyboard, seekStep, preview, controlPositions,
            narrowBreakpoint, controlsHideDelay, cast, layout, logger, timelineData,
        } )
    }, [syncProps, config, classesValue, options, editOptions, defaults, keyboard, seekStep, preview, controlPositions,
        narrowBreakpoint, controlsHideDelay, cast, layout, logger, timelineData] )

    useEffect( () => clearTimers, [clearTimers] )

    useEffect( () => {
        const { events = EMPTY_ARRAY, chapters = EMPTY_ARRAY } = timelineData
        if ( !videoElement || ( chapters.length === 0 && events.length === 0 ) ) return

        const handleInitialLoad = () => {
            if ( chapters.length > 0 )
                loadChaptersFromArray( chapters )
            if ( events.length > 0 )
                loadTimelineEvents( events )
        }

        if ( videoElement.readyState >= 1 ) {
            handleInitialLoad()
        } else {
            videoElement.addEventListener( 'loadedmetadata', handleInitialLoad )
        }

        return () => {
            videoElement.removeEventListener( 'loadedmetadata', handleInitialLoad )
        }
    }, [timelineData, src, videoElement] )

    useEffect( () => {
        if ( !videoElement ) return

        videoElement.textTracks.addEventListener( 'change', syncVideoTracks )
        videoElement.textTracks.addEventListener( 'addtrack', syncVideoTracks )

        syncVideoTracks()

        return () => {
            videoElement.textTracks.removeEventListener( 'change', syncVideoTracks )
            videoElement.textTracks.removeEventListener( 'addtrack', syncVideoTracks )
        }
    }, [videoElement, src, tracks] )

    return (
        <div
            className={classes?.root}
            ref={setContainerElement}
            tabIndex={0}
            style={captionCssVars as CSSProperties}
            data-paused={mediaState.paused || undefined}
            data-playing={mediaState.playing || undefined}
            data-buffering={mediaState.buffering || undefined}
            data-ended={mediaState.ended || undefined}
            data-seeking={mediaState.seeking || undefined}
            data-fullscreen={mediaState.fullscreen || undefined}
            data-pip={mediaState.pip || undefined}
            data-captions={mediaState.captions || undefined}
            data-controls-visible={mediaState.controlsVisible || undefined}
            data-popper-open={mediaState.popperOpen || undefined}
            data-error={mediaState.error || undefined}
            data-touch={isTouch || undefined}
            data-narrow={isNarrow || undefined}
        >

            <div className={classes?.videoPlayerWrapper} style={{ position: "relative", minWidth: 0 }}>

                <video
                    ref={setVideoElement}
                    poster={poster}
                    className={classes?.video}
                    controls={false}
                    preload="metadata"
                    {...videoProps}
                >
                    {hasTracksProp ? (
                        tracks.map( ( track, index ) => (
                            <track
                                id={`${trackIdPrefix}track-${index}`}
                                key={`${track.language}_${track.src}`}
                                kind={track.kind || "subtitles"}
                                // An empty src makes browsers re-request the page.
                                src={track.src || undefined}
                                srcLang={track.language}
                                label={track.label}
                                default={track.default}
                            />
                        ) )
                    ) : (
                        children
                    )}
                </video>

                {controls && <Controls />}
                <ShortcutsOverlay />
            </div>

            {panel}
        </div>
    )
}

export function VideoPlayer ( props: VideoPlayerProps ) {
    return (
        <VideoPlayerProvider cast={props.cast}>
            <VideoPlayerInner {...props} />
        </VideoPlayerProvider>
    )
}

export type { VideoPlayerProps }