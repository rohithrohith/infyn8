// src/components/video-player/control-areas/QualitySetting.tsx
import React, { useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import { ICONS } from '../../../constants/icons'
import MenuList from '../../common/MenuList'
import Popper from '../../common/Popper'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'
import { qualityLabel } from '../../../video-player/hls/quality'

import { PlaybackControllerProps, MenuItem } from '../../../types/video-player/components.types'

export default function QualitySettings ( { variant = 'icon-button', onNavigateBack }: PlaybackControllerProps ) {

    const [dialogOpen, setDialogOpen] = useState( false )

    const { classes, actions, qualityLevels, container, currentQuality, activeQuality, icons } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        actions: state.actions,
        qualityLevels: state.qualityLevels || [],
        container: state.controlsContainerRef,
        currentQuality: state.currentQuality ?? -1,
        activeQuality: state.activeQuality,
        icons: state.icons,
    } ) ) )



    const { setQuality } = actions
    const controllerRef = useRef<HTMLDivElement | null>( null )

    const togglePopper = () => {
        setDialogOpen( ( prev ) => !prev )
    }

    const formattedOptions = useMemo( () => {
        const options: MenuItem[] = [
            {
                value: -1,
                label: qualityLabel( qualityLevels, -1, currentQuality === -1 ? activeQuality : -1, strings.auto ),
                subText: currentQuality === -1 ? strings.adaptive : undefined
            }
        ]

        if ( Array.isArray( qualityLevels ) ) {
            qualityLevels.forEach( ( level ) => {
                options.push( {
                    value: level.index,
                    label: level.label,
                } )
            } )
        }

        return options
    }, [qualityLevels, currentQuality, activeQuality] )


    // --- VARIANT CONDITIONALS ---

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
                position={{ bottom: 70, right: 10 }}
                isOpen={dialogOpen}
                onClose={() => setDialogOpen( false )}
                anchorRef={controllerRef}
                placement='top-end'
                offset={30}
                container={container as HTMLElement | undefined}
            >
                <div className={classes.playbackController?.popper}>
                    <MenuList
                        value={currentQuality}
                        onChange={( newQuality ) => {
                            setQuality( Number( newQuality ) )
                            setDialogOpen( false )
                        }}
                        items={formattedOptions as MenuItem[]}
                    />
                </div>
            </Popper>
        </div>
    )
}