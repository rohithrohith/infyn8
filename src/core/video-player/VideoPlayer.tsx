import { useEffect, useMemo } from "react"
import Hls from "hls.js"

import type { VideoPlayerProps } from "../../types/video-player/player.types"

import { useVideoPlayerStore as useStore, VideoPlayerProvider } from '../../contexts/VideoPlayerContext'
import { mergeVideoPlayerCssClasses } from '../../utilities/mergers'
import { getPlayerConfig } from '../playerConfig'

import Controls from '../../components/video-player/control-areas/Controls'
import { EMPTY_ARRAY, EMPTY_OBJECT } from '../../constants/defaults'
import "../../styles/video-player.scss"

function VideoPlayerInner ( props: VideoPlayerProps ) {

    const {
        src,
        poster,
        classes: userClasses,
        controls = false,
        children,
        panel,
        tracks = EMPTY_ARRAY,
        timelineData = EMPTY_OBJECT as NonNullable<typeof props.timelineData>,
        controllerOptions,
        editOptions,
        defaults,
        keyBindings,
        seekStep,
        preview,
        controlPriority,
        ...extraProps
    } = props

    const { events = EMPTY_ARRAY, chapters = EMPTY_ARRAY } = timelineData

    const classes = useMemo( () => mergeVideoPlayerCssClasses( userClasses, getPlayerConfig().classes ), [userClasses] )

    const {
        setVideoContainerRef: setContainerElement,
        setVideoPlayerRef: setVideoElement,
        eventHandlers: {
            handleProgress,
            handleTimeUpdate,
            handleLoadedMetadata,
            handleWaiting,
            handleOnCanPlay,
            handleError,
            handlePlay,
            handlePause,
            syncVideoTracks,
        },
        initHls,
        destroyHls,
        loadChaptersFromArray,
        loadTimelineEvents,
        setTimelineData,
        setClasses,
        setControllerOptions,
        setEditOptions,
        setDefaults,
        setKeyBindings,
        setSeekStep,
        setControlPriority,
        setPreviewConfig,
        handleKeyDown,
    } = useStore( ( state ) => state.actions )

    const videoElement = useStore( state => state.videoElement )

    // Check for HLS source (.m3u8)
    const isHls = typeof src === 'string' && ( src.includes( '.m3u8' ) || src.includes( 'format=m3u8' ) )

    // Evaluate track source mechanism
    const hasTracksProp = Array.isArray( tracks ) && tracks.length > 0

    // Initialize HLS Engine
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
            // Standard progressive MP4/WebM files
            videoElement.src = src
        }
    }, [videoElement, src, isHls] )

    useEffect( () => {
        setClasses( classes )
    }, [classes] )

    useEffect( () => {
        if ( controllerOptions ) setControllerOptions( controllerOptions )
    }, [controllerOptions] )

    useEffect( () => {
        if ( editOptions ) setEditOptions( editOptions )
    }, [editOptions] )

    useEffect( () => {
        if ( defaults ) setDefaults( defaults )
    }, [defaults] )

    useEffect( () => {
        if ( keyBindings ) setKeyBindings( keyBindings )
    }, [keyBindings] )

    useEffect( () => {
        if ( seekStep ) setSeekStep( seekStep )
    }, [seekStep] )

    useEffect( () => {
        if ( controlPriority ) setControlPriority( controlPriority )
    }, [controlPriority] )

    useEffect( () => {
        if ( preview ) setPreviewConfig( preview )
    }, [preview] )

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
        <div className={classes?.root} ref={setContainerElement} tabIndex={0} onKeyDown={handleKeyDown}>

            <div className={classes?.videoPlayerWrapper} style={{ position: "relative", minWidth: 0 }}>

                {/* Native Video Player — Note: src attribute removed from tag directly */}
                <video
                    ref={setVideoElement}
                    poster={poster}
                    className={classes?.video}
                    onLoadedMetadata={handleLoadedMetadata}
                    onTimeUpdate={handleTimeUpdate}
                    onProgress={handleProgress}
                    onError={handleError}
                    onWaiting={handleWaiting}
                    onCanPlay={handleOnCanPlay}
                    onPlay={handlePlay}
                    onPause={handlePause}
                    controls={controls}
                    preload="metadata"
                    {...extraProps}
                >
                    {hasTracksProp ? (
                        tracks.map( ( track ) => (
                            <track
                                id={String( track.id || track.src )}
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

                <Controls />
            </div>

            {panel}
        </div>
    )
}

export function VideoPlayer ( props: VideoPlayerProps ) {
    return (
        <VideoPlayerProvider>
            <script src="https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1"></script>
            <VideoPlayerInner {...props} />
        </VideoPlayerProvider>
    )
}

export type { VideoPlayerProps }