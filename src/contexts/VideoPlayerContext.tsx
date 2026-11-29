import { createContext, useContext, useRef, type ReactNode } from 'react'
import { useStore } from 'zustand'

import { createVideoPlayerStore } from '../store/videoPlayerStore'
import { KeyBindingAction, VideoPlayerStoreState } from '../types/video-player/player.types'
import type { Logger } from '../shared/logger'
import type { Emitter } from '../shared/events/emitter'
import type { VideoPlayerEventMap } from '../video-player/events'
import type { VideoPlayerInstance } from '../video-player/instance'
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
    return useStore( store, selector )
}

export function useVideoPlayerLogger (): Logger {
    const store = useContext( VideoPlayerContext )
    if ( !store ) {
        throw new Error( 'useVideoPlayerLogger must be used within a VideoPlayerProvider' )
    }
    return store.logger
}

export function useVideoPlayerEmitter (): Emitter<VideoPlayerEventMap, VideoPlayerInstance> {
    const store = useContext( VideoPlayerContext )
    if ( !store ) {
        throw new Error( 'useVideoPlayerEmitter must be used within a VideoPlayerProvider' )
    }
    return store.emitter
}

export function useVideoPlayerInstance (): VideoPlayerInstance {
    const store = useContext( VideoPlayerContext )
    if ( !store ) {
        throw new Error( 'useVideoPlayerInstance must be used within a VideoPlayerProvider' )
    }
    return store.instance
}

export function useKeyBindingLabel ( action: KeyBindingAction ): string {
    const key = useVideoPlayerStore( state => state.keyBindings[action] )
    return getKeyBindingLabel( key )
}