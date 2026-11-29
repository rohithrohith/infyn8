import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react"
import Hls from "hls.js"
import { useShallow } from 'zustand/react/shallow'

import type { VideoPlayerProps } from "../../types/video-player/player.types"

import { useVideoPlayerStore as useStore, useVideoPlayerStoreInstance, VideoPlayerProvider } from '../../contexts/VideoPlayerContext'
import { bindMediaEvents } from '../../video-player/bindings/mediaEvents'
import { bindEventHandlerProps, isEventHandlerProp } from '../../video-player/bindings/eventProps'
import { bindKeyboardScope } from '../../video-player/keyboard/scope'
import { mergeVideoPlayerCssClasses } from '../../utilities/mergers'
import { getPlayerConfig } from '../playerConfig'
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
        classes: userClasses,
        controls = true,
        children,
        panel,
        tracks: tracksProp = EMPTY_ARRAY,
        timelineData: timelineDataProp = EMPTY_OBJECT as NonNullable<typeof props.timelineData>,
        options,
        editOptions,
        defaults,
        keyboard: keyboardProp,
        seekStep,
        preview,
        controlPositions,
        narrowBreakpoint,
        controlsHideDelay,
        cast,
        layout,
        logger,
        ref,
        ...extraProps
    } = props

    // Inline `timelineData={{ chapters }}` / `tracks={[...]}` are new objects every render; keep the last equal one.
    const timelineData = useStableValue( timelineDataProp, isStructurallyEqual )
    const tracks = useStableValue( tracksProp, isStructurallyEqual )
    const keyboard = useStableValue( keyboardProp, isStructurallyEqual )

    const { events = EMPTY_ARRAY, chapters = EMPTY_ARRAY } = timelineData

    // Event handler props (onTimeUpdate, onChapterChange, custom ones) go through the emitter, never onto <video>.
    const videoProps = Object.fromEntries( Object.entries( extraProps ).filter( ( [name] ) => !isEventHandlerProp( name ) ) )

    const classes = useMemo( () => mergeVideoPlayerCssClasses( userClasses, getPlayerConfig().classes ), [userClasses] )

    const {
        setVideoContainerRef: setContainerElement,
        setVideoPlayerRef: setVideoElement,
        eventHandlers: { syncVideoTracks },
        initHls,
        destroyHls,
        loadChaptersFromArray,
        loadTimelineEvents,
        setTimelineData,
        setClasses,
        setOptions,
        setEditOptions,
        setDefaults,
        setKeyboard,
        setLoggerOptions,
        setSeekStep,
        setControlPositions,
        setNarrowBreakpoint,
        setControlsHideDelay,
        setCastEnabled,
        clearTimers,
        setPreviewConfig,
        setLayout,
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

    const isHls = typeof src === 'string' && ( src.includes( '.m3u8' ) || src.includes( 'format=m3u8' ) )

    const hasTracksProp = Array.isArray( tracks ) && tracks.length > 0

    useEffect( () => {
        if ( !videoElement || !src ) return

        let hls: Hls | null = null

        if ( isHls ) {
            if ( Hls.isSupported() ) {
                initHls( videoElement, src )

                return () => {
                    destroyHls()
                }

            } else if ( videoElement.canPlayType( 'application/vnd.apple.mpegurl' ) ) {
                videoElement.src = src
            }
        } else {
            videoElement.src = src
        }
    }, [videoElement, src, isHls] )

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

    useEffect( () => {
        setClasses( classes )
    }, [classes] )

    useEffect( () => {
        if ( options ) setOptions( options )
    }, [options] )

    useEffect( () => {
        if ( editOptions ) setEditOptions( editOptions )
    }, [editOptions] )

    useEffect( () => {
        if ( defaults ) setDefaults( defaults )
    }, [defaults] )

    useEffect( () => {
        setLoggerOptions( logger )
    }, [logger] )

    // After the logger effect, so binding errors and conflicts use this player's logger options.
    useEffect( () => {
        setKeyboard( keyboard )
    }, [keyboard] )

    useEffect( () => {
        if ( seekStep ) setSeekStep( seekStep )
    }, [seekStep] )

    useEffect( () => {
        if ( controlPositions ) setControlPositions( controlPositions )
    }, [controlPositions] )

    useEffect( () => {
        if ( narrowBreakpoint !== undefined ) setNarrowBreakpoint( narrowBreakpoint )
    }, [narrowBreakpoint] )

    useEffect( () => {
        if ( controlsHideDelay !== undefined ) setControlsHideDelay( controlsHideDelay )
    }, [controlsHideDelay] )

    useEffect( () => clearTimers, [clearTimers] )

    useEffect( () => {
        if ( cast !== undefined ) setCastEnabled( cast )
    }, [cast] )

    useEffect( () => {
        if ( preview ) setPreviewConfig( preview )
    }, [preview] )

    useEffect( () => {
        if ( layout ) setLayout( layout )
    }, [layout] )

    useEffect( () => {
        setTimelineData( chapters, events )
    }, [src] )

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
                                src={track.src}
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