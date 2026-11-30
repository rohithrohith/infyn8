import { useCallback, useEffect, useLayoutEffect, useMemo, type KeyboardEvent } from 'react'

import { useVideoPlayerComponents, useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useKeyboardPlatform } from '../../../core/useKeyboardPlatform'
import { getShortcutsOverlayGroups } from '../../../video-player/keyboard/overlay'
import DefaultShortcutsOverlay from '../defaults/ShortcutsOverlay'

// Layout-neutral, so the overlay is positioned against the player wrapper as if this element weren't there.
const CONTENTS = { display: 'contents' } as const

/**
 * The keyboard shortcuts overlay (`components.ShortcutsOverlay`), opened and closed by the `showShortcuts` action.
 * Renders nothing while that action is unbound. Escape closes it, and focus goes back to where it was.
 */
export default function ShortcutsOverlay () {
    const { ShortcutsOverlay: Overlay = DefaultShortcutsOverlay } = useVideoPlayerComponents()
    const strings = useVideoPlayerStrings()
    const isOpen = useVideoPlayerStore( ( state ) => state.isShortcutsOverlayOpen )
    const keyboard = useVideoPlayerStore( ( state ) => state.keyboard )
    const { setShortcutsOverlayOpen } = useVideoPlayerStore( ( state ) => state.actions )
    const platform = useKeyboardPlatform()

    const available = keyboard.enabled && keyboard.bindings.showShortcuts.length > 0
    const open = isOpen && available
    const groups = useMemo( () => getShortcutsOverlayGroups( keyboard, platform, strings ), [keyboard, platform, strings] )
    const close = useCallback( () => setShortcutsOverlayOpen( false ), [setShortcutsOverlayOpen] )

    // Unbinding `showShortcuts` (or disabling shortcuts) while it is open closes it.
    useEffect( () => {
        if ( isOpen && !available ) setShortcutsOverlayOpen( false )
    }, [isOpen, available, setShortcutsOverlayOpen] )

    // A layout effect, so it reads the focus before the overlay's own effects move it inside.
    useLayoutEffect( () => {
        if ( !open ) return
        const previous = document.activeElement

        return () => {
            if ( previous instanceof HTMLElement && previous.isConnected ) previous.focus()
        }
    }, [open] )

    if ( !open ) return null

    const handleKeyDown = ( event: KeyboardEvent<HTMLDivElement> ) => {
        if ( event.key !== 'Escape' ) return
        event.preventDefault()
        close()
    }

    return (
        <div style={CONTENTS} onKeyDown={handleKeyDown}>
            <Overlay groups={groups} close={close} />
        </div>
    )
}
