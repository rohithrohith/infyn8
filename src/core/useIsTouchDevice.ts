import { useSyncExternalStore } from 'react'

const TOUCH_MEDIA_QUERY = '(hover: none) and (pointer: coarse)'

function subscribe ( callback: () => void ) {
    const mediaQueryList = window.matchMedia( TOUCH_MEDIA_QUERY )
    mediaQueryList.addEventListener( 'change', callback )
    return () => mediaQueryList.removeEventListener( 'change', callback )
}

/** Non-reactive read of the same signal as {@link useIsTouchDevice}, for use outside React. */
export function isTouchDevice (): boolean {
    return typeof window !== 'undefined' && window.matchMedia( TOUCH_MEDIA_QUERY ).matches
}

function getSnapshot () {
    return isTouchDevice()
}

function getServerSnapshot () {
    return false
}

/**
 * Mirrors the `(hover: none) and (pointer: coarse)` CSS signal (feature 9) in
 * JS. Reports `false` on the server/first paint, then the real value once
 * mounted, and reacts to the query changing (e.g. a tablet with a mouse
 * docked).
 */
export function useIsTouchDevice (): boolean {
    return useSyncExternalStore( subscribe, getSnapshot, getServerSnapshot )
}
