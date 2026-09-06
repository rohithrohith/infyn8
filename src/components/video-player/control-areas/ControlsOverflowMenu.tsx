import React, { useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import Popper from '../../common/Popper'
import CaptionsToggler from '../playback-controls/CaptionsToggler'
import PlaybackRateController from '../playback-controls/PlaybackRateController'
import PiPToggle from '../playback-controls/PipToggle'
import CastToggle from '../playback-controls/CastToggle'
import { ControlDescriptor } from '../../../types/video-player/components.types'

type PanelId = 'captions' | 'playbackRate'

interface ControlsOverflowMenuProps {
    overflowItems: ControlDescriptor[]
    moreButtonRef: ( el: HTMLElement | null ) => void
}

/**
 * The "more" menu for collapsed right-group controls. Reuses the same
 * main-menu / active-panel navigation Settings.tsx already established, so
 * captions and playback rate open as a nested panel (via their existing
 * `menu`/`settings-menu` variants) while PiP and cast act immediately.
 */
export default function ControlsOverflowMenu ( { overflowItems, moreButtonRef }: ControlsOverflowMenuProps ) {
    const [dialogOpen, setDialogOpen] = useState( false )
    const [activePanel, setActivePanel] = useState<PanelId | null>( null )

    const buttonRef = useRef<HTMLButtonElement | null>( null )

    const { classes, icons, container } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        icons: state.icons,
        container: state.controlsContainerRef,
    } ) ) )

    if ( overflowItems.length === 0 ) return null

    const handleOpen = () => {
        setDialogOpen( prev => !prev )
        container?.classList.add( 'opened-popper' )
    }

    const handleClose = () => {
        setDialogOpen( false )
        setActivePanel( null )
        container?.classList.remove( 'opened-popper' )
    }

    const handleBackToMain = () => setActivePanel( null )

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
                    {activePanel === null && overflowItems.map( item => {
                        switch ( item.id ) {
                            case 'pip':
                                return <PiPToggle key={item.id} variant="menu" onSelect={handleClose} />
                            case 'cast':
                                return <CastToggle key={item.id} variant="menu" onSelect={handleClose} />
                            case 'captions':
                                return (
                                    <MenuButton
                                        key={item.id}
                                        item={{ value: 'captions', label: 'Captions', icon: icons.captions, endIcon: icons.chevronRight }}
                                        onClick={() => setActivePanel( 'captions' )}
                                    />
                                )
                            case 'playbackRate':
                                return (
                                    <MenuButton
                                        key={item.id}
                                        item={{ value: 'playbackRate', label: 'Playback speed', icon: icons.playbackSpeed, endIcon: icons.chevronRight }}
                                        onClick={() => setActivePanel( 'playbackRate' )}
                                    />
                                )
                            default:
                                return null
                        }
                    } )}

                    {activePanel === 'captions' && (
                        <CaptionsToggler variant="settings-menu" onNavigateBack={handleBackToMain} />
                    )}

                    {activePanel === 'playbackRate' && (
                        <>
                            <div className={classes.settings.menuHeader}>
                                <VideoPlayerButton onClick={handleBackToMain} className="buf-ren__popper-back-button">
                                    <div>
                                        {icons.arrowBack}
                                        Playback speed
                                    </div>
                                </VideoPlayerButton>
                            </div>
                            <div className={classes.settings.subMenu}>
                                <PlaybackRateController variant="menu" onNavigateBack={handleBackToMain} />
                            </div>
                        </>
                    )}
                </div>
            </Popper>
        </div>
    )
}
