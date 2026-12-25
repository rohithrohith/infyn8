import { useCallback, useSyncExternalStore } from 'react'
import { useVideoPlayerStore } from '../contexts/VideoPlayerContext'
import { isBehindLiveEdge } from '../video-player/live'

// The live edge keeps moving while nothing fires on the <video> (e.g. while paused), so it's also checked this often.
const CHECK_INTERVAL_MS = 1000

const SEEK_EVENTS = ['seeked', 'play', 'pause'] as const

function getServerSnapshot () {
    return false
}

/** True while a live stream plays behind its live edge (see `isBehindLiveEdge`). Always false for other sources. */
export function useIsBehindLiveEdge (): boolean {
    const isLive = useVideoPlayerStore( ( state ) => state.isLive )
    const video = useVideoPlayerStore( ( state ) => state.videoElement )
    const hls = useVideoPlayerStore( ( state ) => state.hlsInstance )

    const subscribe = useCallback( ( onChange: () => void ) => {
        if ( !isLive || !video ) return () => { }

        const intervalId = window.setInterval( onChange, CHECK_INTERVAL_MS )
        SEEK_EVENTS.forEach( ( type ) => video.addEventListener( type, onChange ) )
        return () => {
            window.clearInterval( intervalId )
            SEEK_EVENTS.forEach( ( type ) => video.removeEventListener( type, onChange ) )
        }
    }, [isLive, video] )

    const getSnapshot = () => {
        if ( !isLive || !video ) return false
        const { seekable } = video
        return isBehindLiveEdge( {
            currentTime: video.currentTime,
            seekableEnd: seekable.length ? seekable.end( seekable.length - 1 ) : null,
            liveSyncPosition: hls?.liveSyncPosition ?? null,
            targetDuration: hls?.latestLevelDetails?.targetduration ?? null,
        } )
    }

    return useSyncExternalStore( subscribe, getSnapshot, getServerSnapshot )
}
