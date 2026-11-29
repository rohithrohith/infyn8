import React, { useMemo, useRef, useState } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import Popper from '../../common/Popper'
import MenuList from '../../common/MenuList'
import { CaptionsTogglerProps, MenuItem } from '../../../types/video-player/components.types'
import CaptionsSetting from './CaptionsSettings'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'



export default function CaptionsToggler ( { variant = 'switch-toggle', onNavigateBack }: CaptionsTogglerProps ) {

    const [dialogOpen, setDialogOpen] = useState( false )

    const controllerRef = useRef<HTMLDivElement | null>( null )

    const { actions, icons, areCaptionsEnabled, container, classes, tracks, activeTrack } = useVideoPlayerStore( useShallow( ( state ) => ( {
        actions: state.actions,
        activeTrack: state.activeTrack,
        classes: state.classes,
        icons: state.icons,
        tracks: state.tracks,
        container: state.controlsContainerRef,
        areCaptionsEnabled: state.areCaptionsEnabled,
    } ) ) )

    const { setActiveTrack, toggleCaptions } = actions

    const options = useMemo( () => {
        const options: any[] = [{ value: "off", label: strings.off }]
        options.push( ...tracks.map( track => ( { value: track.id || track.label || track.language || track.src, label: track.label, subText: track.language } ) ) )
        return options
    }, [tracks] )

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
