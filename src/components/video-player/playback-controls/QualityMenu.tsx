// src/components/video-player/playback-controls/QualityMenu.tsx
import React, { useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuList from '../../common/MenuList'
import Popper from '../../common/Popper'
import { levelLabel, qualityLabel } from '../../../video-player/hls/quality'
import { useControlRowPlacement } from '../../../contexts/ControlRowPlacementContext'

import { PlaybackControllerProps, MenuItem } from '../../../types/video-player/components.types'

export default function QualityMenu ( { variant = 'icon-button', onNavigateBack }: PlaybackControllerProps ) {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const [dialogOpen, setDialogOpen] = useState( false )

    const { classes, actions, qualityLevels, container, currentQuality, activeQuality } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        actions: state.actions,
        qualityLevels: state.qualityLevels || [],
        container: state.controlsContainerRef,
        currentQuality: state.currentQuality ?? -1,
        activeQuality: state.activeQuality,
    } ) ) )



    const { setQuality } = actions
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
        const options: MenuItem[] = [
            {
                value: -1,
                label: qualityLabel( qualityLevels, -1, currentQuality === -1 ? activeQuality : -1, strings ),
                subText: currentQuality === -1 ? strings.adaptive : undefined
            }
        ]

        if ( Array.isArray( qualityLevels ) ) {
            qualityLevels.forEach( ( level ) => {
                options.push( {
                    value: level.index,
                    label: levelLabel( level, strings ),
                } )
            } )
        }

        return options
    }, [qualityLevels, currentQuality, activeQuality, strings] )


    // --- VARIANT CONDITIONALS ---

    // Nothing to pick until the HLS manifest lists levels.
    if ( variant !== 'menu' && qualityLevels.length === 0 ) return null

    // 1. If rendered inside the settings panel (YouTube style), render the list directly
    if ( variant === 'menu' ) {
        return (
            <MenuList
                value={String( currentQuality )}
                onChange={( newQuality ) => {
                    setQuality( Number( newQuality ) )
                    if ( onNavigateBack ) onNavigateBack()
                }}
                items={formattedOptions as MenuItem[]}
            />
        )
    }

    // 2. Otherwise fallback to the standalone control bar button popup
    return (
        <div className={classes.playbackController?.root}>

            <div ref={controllerRef}>
                <VideoPlayerButton
                    variant="stretched"
                    icon={icons.quality}
                    onClick={togglePopper}
                    aria-label={strings.quality}
                    aria-haspopup="dialog"
                    aria-expanded={dialogOpen}
                    tooltip={strings.quality}
                />
            </div>

            {/* The Popper */}
            <Popper
                label={strings.quality}
                position={rowPlacement === 'top' ? { top: 50, right: 10 } : { bottom: 70, right: 10 }}
                isOpen={dialogOpen}
                onClose={closePopper}
                anchorRef={controllerRef}
                placement={rowPlacement === 'top' ? 'bottom-end' : 'top-end'}
                offset={30}
                container={container as HTMLElement | undefined}
            >
                <div className={classes.playbackController?.popper}>
                    <MenuList
                        value={currentQuality}
                        onChange={( newQuality ) => {
                            setQuality( Number( newQuality ) )
                            closePopper()
                        }}
                        items={formattedOptions as MenuItem[]}
                    />
                </div>
            </Popper>
        </div>
    )
}