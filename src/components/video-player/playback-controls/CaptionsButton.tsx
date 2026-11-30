import React, { useMemo, useRef, useState } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import Popper from '../../common/Popper'
import MenuList from '../../common/MenuList'
import { CaptionsButtonProps, MenuItem } from '../../../types/video-player/components.types'
import CaptionsSetting from './CaptionsSettings'



export default function CaptionsButton ( { variant = 'switch-toggle', onNavigateBack }: CaptionsButtonProps ) {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const [dialogOpen, setDialogOpen] = useState( false )

    const controllerRef = useRef<HTMLDivElement | null>( null )

    const { actions, areCaptionsEnabled, areCaptionsAvailable, container, classes, tracks, activeTrack } = useVideoPlayerStore( useShallow( ( state ) => ( {
        actions: state.actions,
        areCaptionsAvailable: state.areCaptionsAvailable,
        activeTrack: state.activeTrack,
        classes: state.classes,
        tracks: state.tracks,
        container: state.controlsContainerRef,
        areCaptionsEnabled: state.areCaptionsEnabled,
    } ) ) )

    const { setActiveTrack, toggleCaptions } = actions

    const options = useMemo( () => {
        const options: any[] = [{ value: "off", label: strings.stateOff }]
        options.push( ...tracks.map( track => ( { value: track.id || track.label || track.language || track.src, label: track.label, subText: track.language } ) ) )
        return options
    }, [tracks, strings] )

    const isPopper = variant === 'popper'

    if ( variant === 'menu' ) {
        return (
            <MenuList
                value={!areCaptionsEnabled ? "off" : activeTrack || "off"}
                onChange={( newTrackId ) => setActiveTrack( newTrackId === "off" ? null : newTrackId )}
                items={options as MenuItem[]}
            />
        )
    }

    if ( variant === "settings-menu" ) {
        return (
            <CaptionsSetting onNavigateBack={onNavigateBack!} options={options} />
        )
    }


    // The button alone hides without tracks; the menus above still list "Off".
    if ( !areCaptionsAvailable ) return null

    return (
        <div>
            <div ref={controllerRef}>
                <VideoPlayerButton
                    aria-label={strings.captions}
                    aria-haspopup={isPopper ? 'dialog' : undefined}
                    aria-expanded={isPopper ? dialogOpen : undefined}
                    aria-pressed={isPopper ? undefined : areCaptionsEnabled}
                    tooltip={strings.captions}
                    shortcutAction={isPopper ? undefined : 'toggleCaptions'}
                    icon={areCaptionsEnabled ? icons.captions : icons.captionsOff}
                    onClick={() => isPopper ? setDialogOpen( p => !p ) : toggleCaptions()}
                    variant="stretched"
                />
            </div>

            {/* The Popper */}
            <Popper
                label={strings.captions}
                position={{
                    bottom: 70,
                    right: 10
                }}
                isOpen={dialogOpen}
                onClose={() => setDialogOpen( false )}
                anchorRef={controllerRef}
                placement='top-end'
                offset={30}
                container={container as HTMLElement | undefined}
            >
                {/* Your menu contents go inside here */}
                <div className={classes.playbackController.popper}>
                    <MenuList value={!areCaptionsEnabled ? "off" : activeTrack || "off"} onChange={( newTrackId ) => setActiveTrack( newTrackId === "off" ? null : newTrackId )} items={options as MenuItem[]} />
                </div>
            </Popper>

        </div>
    )
}
