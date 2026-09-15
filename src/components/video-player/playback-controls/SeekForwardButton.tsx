import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

interface SeekForwardButtonProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the seek fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

export default function SeekForwardButton ( { variant = 'icon-button', onSelect }: SeekForwardButtonProps ) {

    const { icons, seekStep, controllerOptions, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        seekStep: state.seekStep,
        controllerOptions: state.controllerOptions,
        actions: state.actions,
    } ) ) )

    const shortcut = useKeyBindingLabel( 'seekForward' )

    if ( controllerOptions?.seekPlus10 === false ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'seekForward', label: `Forward ${seekStep}s`, icon: icons.seekForward }}
                onClick={() => { actions.seekPlusTen(); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.seekForward}
            onClick={() => actions.seekPlusTen()}
            tooltip={`Forward ${seekStep}s`}
            shortcuts={[[shortcut]]}
        />
    )
}
