// src/components/video-player/playback-controls/PlaybackRateMenu.tsx
import React, { useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuList from '../../common/MenuList'
import { formatPlayerString } from '../../../video-player/strings'
import Popper from '../../common/Popper'
import { useControlRowPlacement } from '../../../contexts/ControlRowPlacementContext'

import { PlaybackControllerProps, MenuItem } from '../../../types/video-player/components.types'

export default function PlaybackRateMenu ( { variant = 'icon-button', onNavigateBack }: PlaybackControllerProps ) {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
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
        return playbackRateOptions.map( rate => rate !== 1 ? rate : ( { value: rate, label: formatPlayerString( strings, 'playbackRateValue', { rate } ), subText: strings.normal } ) )
    }, [playbackRateOptions, strings] )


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
                    icon={icons.playbackSpeed}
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