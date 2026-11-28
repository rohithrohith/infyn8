import { useCallback, useSyncExternalStore } from 'react'
import { useVideoPlayerStore } from '../contexts/VideoPlayerContext'

function getServerSnapshot () {
    return false
}

/** True while the player's controls container is narrower than the configured `narrowBreakpoint`. */
export function useIsNarrowPlayer (): boolean {
    const container = useVideoPlayerStore( ( state ) => state.controlsContainerRef )
    const breakpoint = useVideoPlayerStore( ( state ) => state.narrowBreakpoint )

    // The container arrives through a callback ref, so it starts null and the observer
    // subscribes once it lands.
    const subscribe = useCallback( ( onChange: () => void ) => {
        if ( !container ) return () => { }

        const observer = new ResizeObserver( onChange )
        observer.observe( container )
        return () => observer.disconnect()
    }, [container] )

    // Read during render, so a player mounted narrow paints the narrow layout on its first
    // frame instead of waiting for the observer's first callback. Returning the boolean
    // (not the width) keeps resizes within one side of the breakpoint from re-rendering.
    const getSnapshot = () => container !== null && container.getBoundingClientRect().width < breakpoint

    return useSyncExternalStore( subscribe, getSnapshot, getServerSnapshot )
}
