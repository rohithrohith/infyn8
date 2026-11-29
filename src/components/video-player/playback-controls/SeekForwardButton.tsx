import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import { DEFAULT_STRINGS as strings, formatString } from '../../../video-player/strings'

interface SeekForwardButtonProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the seek fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

export default function SeekForwardButton ( { variant = 'icon-button', onSelect }: SeekForwardButtonProps ) {

    const { icons, seekStep, options, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        seekStep: state.seekStep,
        options: state.options,
        actions: state.actions,
    } ) ) )

    const shortcut = useKeyBindingLabel( 'seekForward' )

    if ( options?.seekPlus10 === false ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'seekForward', label: formatString( strings.seekForwardShort, { seconds: seekStep } ), icon: icons.seekForward }}
                onClick={() => { actions.seekPlusTen( 1, 'button' ); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.seekForward}
            onClick={() => actions.seekPlusTen( 1, 'button' )}
            aria-label={formatString( strings.seekForward, { seconds: seekStep } )}
            tooltip={formatString( strings.seekForwardShort, { seconds: seekStep } )}
            shortcuts={[[shortcut]]}
        />
    )
}
