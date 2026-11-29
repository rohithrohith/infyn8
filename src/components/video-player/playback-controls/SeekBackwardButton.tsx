import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

interface SeekBackwardButtonProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the seek fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

export default function SeekBackwardButton ( { variant = 'icon-button', onSelect }: SeekBackwardButtonProps ) {

    const { icons, seekStep, options, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        seekStep: state.seekStep,
        options: state.options,
        actions: state.actions,
    } ) ) )

    const shortcut = useKeyBindingLabel( 'seekBackward' )

    if ( options?.seekMinus10 === false ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'seekBackward', label: `Back ${seekStep}s`, icon: icons.seekBackward }}
                onClick={() => { actions.seekMinusTen( 1, 'button' ); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.seekBackward}
            onClick={() => actions.seekMinusTen( 1, 'button' )}
            tooltip={`Back ${seekStep}s`}
            shortcuts={[[shortcut]]}
        />
    )
}
