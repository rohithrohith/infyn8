import { useSyncExternalStore } from 'react'

import { detectPlatform, type KeyboardPlatform } from '../video-player/keyboard/binding'

const subscribe = () => () => {}

const getServerSnapshot = (): KeyboardPlatform => 'other'

/**
 * The platform shortcut labels are rendered for. `'other'` on the server and while hydrating, so the server
 * markup matches, then the real platform; a client-only mount reads the real platform on its first render.
 */
export function useKeyboardPlatform (): KeyboardPlatform {
    return useSyncExternalStore( subscribe, detectPlatform, getServerSnapshot )
}
