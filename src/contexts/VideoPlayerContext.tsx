import { createContext, useContext, useRef, type ReactNode } from 'react'
import { useStore as useZustandStore } from 'zustand'

import { createVideoPlayerStore } from '../store/videoPlayerStore'
import { KeyBindingAction, VideoPlayerStoreState } from '../types/video-player/player.types'
import type { Logger } from '../shared/logger'
import { getKeyBindingLabel } from '../utilities/keyBindings'

type VideoPlayerStoreInstance = ReturnType<typeof createVideoPlayerStore>
const VideoPlayerContext = createContext<VideoPlayerStoreInstance | null>( null )

export function VideoPlayerProvider ( { children }: { children: ReactNode } ) {

    const storeRef = useRef<VideoPlayerStoreInstance | null>( null )
    if ( !storeRef.current ) {
        storeRef.current = createVideoPlayerStore()
    }

    return (
        <VideoPlayerContext.Provider value={storeRef.current}>
            <script src="https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1"></script>
            {children}
        </VideoPlayerContext.Provider>
    )
}

export function useVideoPlayerStoreInstance (): VideoPlayerStoreInstance {
    const store = useContext( VideoPlayerContext )
    if ( !store ) {
        throw new Error( 'useVideoPlayerStoreInstance must be used within a VideoPlayerProvider' )
    }
    return store
}

// 2. Hook for selecting state (Reactive)
export function useVideoPlayerStore<T> ( selector: ( state: VideoPlayerStoreState ) => T ): T {
    const store = useVideoPlayerStoreInstance()
    return useZustandStore( store, selector )
}

export function useVideoPlayerEventBus () {
    return useVideoPlayerStore( state => state.eventBus )
}

export function useVideoPlayerLogger (): Logger {
    const store = useContext( VideoPlayerContext )
    if ( !store ) {
        throw new Error( 'useVideoPlayerLogger must be used within a VideoPlayerProvider' )
    }
    return store.logger
}

export function useKeyBindingLabel ( action: KeyBindingAction ): string {
    const key = useVideoPlayerStore( state => state.keyBindings[action] )
    return getKeyBindingLabel( key )
}