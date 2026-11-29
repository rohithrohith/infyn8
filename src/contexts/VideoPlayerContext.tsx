import { createContext, useContext, useRef, type ReactNode } from 'react'
import { useStore } from 'zustand'

import { createVideoPlayerStore } from '../store/videoPlayerStore'
import { VideoPlayerStoreState } from '../types/video-player/player.types'
import { getAriaKeyShortcuts, getShortcutLabel, type ShortcutAction } from '../video-player/keyboard/labels'
import type { Logger } from '../shared/logger'
import type { Emitter } from '../shared/events/emitter'
import type { VideoPlayerEventMap } from '../video-player/events'
import type { VideoPlayerInstance } from '../video-player/instance'
import { useKeyboardPlatform } from '../core/useKeyboardPlatform'

type VideoPlayerStoreInstance = ReturnType<typeof createVideoPlayerStore>
const VideoPlayerContext = createContext<VideoPlayerStoreInstance | null>( null )

export function VideoPlayerProvider ( { children, cast }: { children: ReactNode, cast?: boolean } ) {

    const storeRef = useRef<VideoPlayerStoreInstance | null>( null )
    if ( !storeRef.current ) {
        storeRef.current = createVideoPlayerStore( { cast } )
    }

    return (
        <VideoPlayerContext.Provider value={storeRef.current}>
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

/** The label of `action`'s first key binding, e.g. `'Space'` or `'⌘K'`, or `null` when it is unbound. Works for custom actions too. */
export function useShortcutLabel ( action: ShortcutAction ): string | null {
    const platform = useKeyboardPlatform()
    return useVideoPlayerStore( state => getShortcutLabel( state.keyboard, action, platform ) )
}

/** Every key binding of `action` as an `aria-keyshortcuts` value, or `undefined` when it is unbound. Works for custom actions too. */
export function useAriaKeyShortcuts ( action: ShortcutAction ): string | undefined {
    const platform = useKeyboardPlatform()
    return useVideoPlayerStore( state => getAriaKeyShortcuts( state.keyboard, action, platform ) )
}