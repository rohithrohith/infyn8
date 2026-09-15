import React, { useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import Popper from '../../common/Popper'
import { ControlDescriptor } from '../../../types/video-player/components.types'

interface ControlsOverflowMenuProps {
    overflowItems: ControlDescriptor[]
    moreButtonRef: ( el: HTMLElement | null ) => void
}

/**
 * The "more" menu for a control group's collapsed items. Renders purely from
 * each item's own `menuRow` (see `ControlDescriptor`) instead of switching on
 * hardcoded ids, so it works unchanged for any group's descriptor list -
 * `action` fires once and closes the menu, `panel` swaps the menu body for
 * nested content behind a back header (the same main-menu/active-panel
 * navigation `Settings.tsx` uses), and `custom` lets a self-contained control
 * render its own row(s).
 */
export default function ControlsOverflowMenu ( { overflowItems, moreButtonRef }: ControlsOverflowMenuProps ) {
    const [dialogOpen, setDialogOpen] = useState( false )
    const [activePanelId, setActivePanelId] = useState<string | null>( null )

    const buttonRef = useRef<HTMLButtonElement | null>( null )

    const { classes, icons, container, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        icons: state.icons,
        container: state.controlsContainerRef,
        actions: state.actions,
    } ) ) )

    if ( overflowItems.length === 0 ) return null

    const handleOpen = () => {
        // The "more" button toggles - read the pre-toggle state to register the
        // matching open/close transition, not an open every time it's clicked.
        const willOpen = !dialogOpen
        setDialogOpen( willOpen )
        if ( willOpen ) actions.registerPopperOpen()
        else actions.registerPopperClose()
    }

    const handleClose = () => {
        setDialogOpen( false )
        setActivePanelId( null )
        actions.registerPopperClose()
    }

    const handleBackToMain = () => setActivePanelId( null )

    const activeItem = overflowItems.find( item => item.id === activePanelId )
    const activePanel = activeItem?.menuRow?.kind === 'panel' ? activeItem.menuRow : null

    return (
        <div className={classes.controlsOverflow.root}>
            <VideoPlayerButton
                ref={( el ) => { buttonRef.current = el; moreButtonRef( el ) }}
                variant="stretched"
                icon={icons.more}
                tooltip="More options"
                onClick={handleOpen}
            />

            <Popper
                preventPropagation={false}
                position={{ bottom: 70, right: 10 }}
                isOpen={dialogOpen}
                onClose={handleClose}
                anchorRef={buttonRef}
                placement="top-end"
                offset={30}
                container={container as HTMLElement | undefined}
            >
                <div className={classes.controlsOverflow.popper}>
                    {!activePanel && overflowItems.map( item => {
                        const { menuRow } = item

                        if ( !menuRow ) {
                            if ( process.env.NODE_ENV !== 'production' )
                                console.warn( `ControlsOverflowMenu: collapsed control "${item.id}" has no menuRow - it won't appear in the "more" menu.` )
                            return null
                        }

                        if ( menuRow.kind === 'action' ) {
                            return (
                                <MenuButton
                                    key={item.id}
                                    item={{ value: item.id, label: menuRow.label, icon: menuRow.icon }}
                                    onClick={() => { menuRow.onSelect(); handleClose() }}
                                />
                            )
                        }

                        if ( menuRow.kind === 'panel' ) {
                            return (
                                <MenuButton
                                    key={item.id}
                                    item={{ value: item.id, label: menuRow.label, icon: menuRow.icon, endIcon: icons.chevronRight }}
                                    onClick={() => setActivePanelId( item.id )}
                                />
                            )
                        }

                        return <React.Fragment key={item.id}>{menuRow.renderRow( handleClose )}</React.Fragment>
                    } )}

                    {activePanel && activePanel.renderPanel( handleBackToMain, handleClose )}
                </div>
            </Popper>
        </div>
    )
}
