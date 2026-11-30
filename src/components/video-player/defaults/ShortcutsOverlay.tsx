import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent } from 'react'

import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { SHORTCUTS_OVERLAY_ATTRIBUTE } from '../../../video-player/keyboard/guard'
import type { ShortcutsOverlayProps } from '../../../video-player/components'
import VideoPlayerButton from '../VideoPlayerButton'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** The default `ShortcutsOverlay`: a modal dialog that takes focus and keeps Tab inside it. */
export default function ShortcutsOverlay ( { groups, close }: ShortcutsOverlayProps ) {
    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const classes = useVideoPlayerStore( ( state ) => state.classes.shortcutsOverlay )

    const titleId = useId()
    const dialogRef = useRef<HTMLDivElement>( null )

    useEffect( () => {
        dialogRef.current?.querySelector<HTMLElement>( FOCUSABLE )?.focus()
    }, [] )

    const handleKeyDown = ( event: KeyboardEvent<HTMLDivElement> ) => {
        if ( event.key !== 'Tab' || !dialogRef.current ) return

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
