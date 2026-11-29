import { useEffect, useId, useMemo, useRef, type KeyboardEvent, type MouseEvent } from 'react'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useKeyboardPlatform } from '../../../core/useKeyboardPlatform'
import { SHORTCUTS_OVERLAY_ATTRIBUTE } from '../../../video-player/keyboard/guard'
import { getShortcutsOverlayGroups } from '../../../video-player/keyboard/overlay'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'
import VideoPlayerButton from '../VideoPlayerButton'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** The keyboard shortcuts dialog, opened and closed by the `showShortcuts` action. Renders nothing while that action is unbound. */
export default function ShortcutsOverlay () {
    const isOpen = useVideoPlayerStore( ( state ) => state.isShortcutsOverlayOpen )
    const keyboard = useVideoPlayerStore( ( state ) => state.keyboard )
    const classes = useVideoPlayerStore( ( state ) => state.classes.shortcutsOverlay )
    const icons = useVideoPlayerStore( ( state ) => state.icons )
    const { setShortcutsOverlayOpen } = useVideoPlayerStore( ( state ) => state.actions )
    const platform = useKeyboardPlatform()

    const titleId = useId()
    const dialogRef = useRef<HTMLDivElement>( null )

    const available = keyboard.enabled && keyboard.bindings.showShortcuts.length > 0
    const open = isOpen && available
    const groups = useMemo( () => getShortcutsOverlayGroups( keyboard, platform ), [keyboard, platform] )

    // Unbinding `showShortcuts` (or disabling shortcuts) while it is open closes it.
    useEffect( () => {
        if ( isOpen && !available ) setShortcutsOverlayOpen( false )
    }, [isOpen, available, setShortcutsOverlayOpen] )

    // Focus moves into the dialog on open and back to where it was on close.
    useEffect( () => {
        if ( !open ) return
        const previous = document.activeElement
        dialogRef.current?.querySelector<HTMLElement>( FOCUSABLE )?.focus()

        return () => {
            if ( previous instanceof HTMLElement && previous.isConnected ) previous.focus()
        }
    }, [open] )

    if ( !open ) return null

    const close = () => setShortcutsOverlayOpen( false )

    const handleKeyDown = ( event: KeyboardEvent<HTMLDivElement> ) => {
        if ( event.key === 'Escape' ) {
            event.preventDefault()
            close()
            return
        }
        if ( event.key !== 'Tab' || !dialogRef.current ) return

        // Keep Tab inside the dialog.
        const focusable = Array.from( dialogRef.current.querySelectorAll<HTMLElement>( FOCUSABLE ) )
        if ( focusable.length === 0 ) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if ( event.shiftKey && ( active === first || !dialogRef.current.contains( active ) ) ) {
            event.preventDefault()
            last.focus()
        } else if ( !event.shiftKey && active === last ) {
            event.preventDefault()
            first.focus()
        }
    }

    const handleBackdropClick = ( event: MouseEvent<HTMLDivElement> ) => {
        if ( event.target === event.currentTarget ) close()
    }

    return (
        <div className={classes.root} onClick={handleBackdropClick}>
            <div
                ref={dialogRef}
                className={classes.dialog}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onKeyDown={handleKeyDown}
                {...{ [SHORTCUTS_OVERLAY_ATTRIBUTE]: '' }}
            >
                <div className={classes.header}>
                    <h2 id={titleId} className={classes.title}>{strings.keyboardShortcuts}</h2>
                    <VideoPlayerButton
                        className={classes.closeButton}
                        icon={icons.close}
                        onClick={close}
                        aria-label={strings.closeKeyboardShortcuts}
                        tooltip={strings.closeKeyboardShortcuts}
                        shortcutAction="showShortcuts"
                    />
                </div>

                {/* Focusable so the list can be scrolled from the keyboard. */}
                <div className={classes.body} tabIndex={0}>
                    {groups.map( ( group ) => (
                        <section key={group.title} className={classes.group}>
                            <h3 className={classes.groupTitle}>{group.title}</h3>
                            <dl className={classes.list}>
                                {group.items.map( ( item ) => (
                                    <div key={item.action} className={classes.item}>
                                        <dt className={classes.description}>{item.description}</dt>
                                        <dd className={classes.keys}>
                                            {item.keys.map( ( key ) => <kbd key={key} className={classes.key}>{key}</kbd> )}
                                        </dd>
                                    </div>
                                ) )}
                            </dl>
                        </section>
                    ) )}
                </div>
            </div>
        </div>
    )
}
