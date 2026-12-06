import { createContext, useContext, useRef, type ReactNode } from 'react'
import { useStore } from 'zustand'

import { createVideoPlayerStore } from '../store/videoPlayerStore'
import type { VideoPlayerStoreState } from '../types/video-player/player.types'
import type { VideoPlayerIcons } from '../constants/icons'
import type { VideoPlayerStrings } from '../video-player/strings'
import type { VideoPlayerComponents } from '../video-player/components'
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

/** @internal The error names `caller` when given; built-in controls leave it out. */
export function useVideoPlayerStoreInstance ( caller?: string ): VideoPlayerStoreInstance {
    const store = useContext( VideoPlayerContext )
    if ( !store ) {
        const subject = caller ? `${caller} was` : 'A video player control or hook was'
        throw new Error( `[infyn8] ${subject} used outside a <VideoPlayer>. Render it inside the player: in its children (they render over the video, also in fullscreen) or in a component the player renders.` )
    }
    return store
}

/** @internal Selects from the internal store. Not public API: consumers use `useVideoPlayerState`. */
export function useVideoPlayerStore<T> ( selector: ( state: VideoPlayerStoreState ) => T ): T {
    const store = useVideoPlayerStoreInstance()
    return useStore( store, selector )
}

/** @internal This player's icons: built-ins with the `icons` overrides applied. Every component reads icons here. */
export function useVideoPlayerIcons (): VideoPlayerIcons {
    return useVideoPlayerStore( state => state.icons )
}

/** @internal This player's text: `DEFAULT_STRINGS` with the `strings` overrides applied. Every component reads text here. */
export function useVideoPlayerStrings (): VideoPlayerStrings {
    return useVideoPlayerStore( state => state.strings )
}

/** @internal Only the `components` overrides; each caller falls back to its own default, e.g. `{ Spinner = DefaultSpinner }`. */
export function useVideoPlayerComponents (): Partial<VideoPlayerComponents> {
    return useVideoPlayerStore( state => state.components )
}

export function useVideoPlayerLogger (): Logger {
    return useVideoPlayerStoreInstance( 'useVideoPlayerLogger' ).logger
}

export function useVideoPlayerEmitter (): Emitter<VideoPlayerEventMap, VideoPlayerInstance> {
    return useVideoPlayerStoreInstance( 'useVideoPlayerEmitter' ).emitter
}

/**
 * The player's imperative API (`play()`, `seekTo()`, `state`, ...) from inside a `VideoPlayer`:
 * for custom controls in its children, which don't hold the player's `ref`. Stable for the player's lifetime.
 * @throws When rendered outside a `VideoPlayer`.
 */
export function useVideoPlayerInstance (): VideoPlayerInstance {
    return useVideoPlayerStoreInstance( 'useVideoPlayerInstance' ).instance
}

/**
 * The label of `action`'s first key binding, e.g. `'Space'` or `'⌘K'`, or `null` when it is unbound. Works for custom actions too.
 * Show it in a custom control's tooltip so it follows the player's `keyboard` bindings.
 * @throws When rendered outside a `VideoPlayer`.
 */
export function useShortcutLabel ( action: ShortcutAction ): string | null {
    const platform = useKeyboardPlatform()
    const store = useVideoPlayerStoreInstance( 'useShortcutLabel' )
    return useStore( store, state => getShortcutLabel( state.keyboard, action, platform, state.strings ) )
}

/** Every key binding of `action` as an `aria-keyshortcuts` value, or `undefined` when it is unbound. Works for custom actions too. */
export function useAriaKeyShortcuts ( action: ShortcutAction ): string | undefined {
    const platform = useKeyboardPlatform()
    return useVideoPlayerStore( state => getAriaKeyShortcuts( state.keyboard, action, platform ) )
}