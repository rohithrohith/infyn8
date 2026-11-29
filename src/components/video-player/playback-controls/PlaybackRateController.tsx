// src/components/video-player/control-areas/PlaybackRateController.tsx
import React, { useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import { ICONS } from '../../../constants/icons'
import MenuList from '../../common/MenuList'
import Popper from '../../common/Popper'
import { useControlRowPlacement } from '../../../contexts/ControlRowPlacementContext'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'

import { PlaybackControllerProps, MenuItem } from '../../../types/video-player/components.types'

export default function PlaybackRateController ( { variant = 'icon-button', onNavigateBack }: PlaybackControllerProps ) {

    const [dialogOpen, setDialogOpen] = useState( false )

    const { classes, actions, playbackRateOptions, container, playbackRate } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        actions: state.actions,
        playbackRateOptions: state.playbackRateOptions,
        container: state.controlsContainerRef,
        playbackRate: state.playbackRate
    } ) ) )

    const { setPlaybackRate } = actions
    const rowPlacement = useControlRowPlacement()
    const controllerRef = useRef<HTMLDivElement | null>( null )

    // Toggles - read the pre-toggle state to register the matching open/close
    // transition, not an open every time it's clicked.
    const togglePopper = () => {
        const willOpen = !dialogOpen
        setDialogOpen( willOpen )
        if ( willOpen ) actions.registerPopperOpen()
        else actions.registerPopperClose()
    }

    const closePopper = () => {
        setDialogOpen( false )
        actions.registerPopperClose()
    }

    const formattedOptions = useMemo( () => {
        if ( !playbackRateOptions || playbackRateOptions.length === 0 )
            return []
        return playbackRateOptions.map( rate => rate !== 1 ? rate : ( { value: rate, label: `${rate}x`, subText: strings.normal } ) )
    }, [playbackRateOptions] )


    // --- VARIANT CONDITIONALS ---

    // 1. If rendered inside the YouTube-style settings panel, just render the list directly
    if ( variant === 'menu' ) {
        return (
            <MenuList
                value={playbackRate}
                onChange={( newRate ) => {
                    setPlaybackRate( +newRate )
                    // Optional: Navigate back instantly upon making a selection
                    if ( onNavigateBack ) onNavigateBack()
                }}
                items={formattedOptions as MenuItem[]}
            />
        )
    }

    // 2. Otherwise fallback to the traditional, standalone control bar button popup
    return (
        <div className={classes.playbackController.root}>

            <div ref={controllerRef}>
                <VideoPlayerButton
                    variant="stretched"
                    icon={ICONS.playbackSpeed}
                    onClick={togglePopper}
                    aria-label={strings.playbackSpeed}
                    aria-haspopup="dialog"
                    aria-expanded={dialogOpen}
                    tooltip={strings.playbackSpeed}
                />
            </div>

            {/* The Popper */}
            <Popper
                label={strings.playbackSpeed}
                preventPropagation={false}
                position={rowPlacement === 'top' ? { top: 50, right: 10 } : { bottom: 70, right: 10 }}
                isOpen={dialogOpen}
                onClose={closePopper}
                anchorRef={controllerRef}
                placement={rowPlacement === 'top' ? 'bottom-end' : 'top-end'}
                offset={30}
                container={container as HTMLElement | undefined}
            >
                <div className={classes.settings.popper}>
                    <MenuList
                        value={playbackRate}
                        onChange={( newRate ) => setPlaybackRate( +newRate )}
                        items={formattedOptions as MenuItem[]}
                    />
                </div>
            </Popper>
        </div>
    )
}