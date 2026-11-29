import React, { useState, useEffect } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'

interface PipToggleProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the toggle fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

const PiPToggle = ( { variant = 'icon-button', onSelect }: PipToggleProps ) => {

    const [isSupported, setIsSupported] = useState<boolean>( false )

    const isPiPActive = useVideoPlayerStore( state => state.isPiPActive )
    const icons = useVideoPlayerStore( state => state.icons )
    const shortcut = useKeyBindingLabel( 'togglePiP' )
    const handlePiPToggle = useVideoPlayerStore( state => state.actions.handlePiPToggle )

    useEffect( () => {
        if ( typeof document !== 'undefined' && 'pictureInPictureEnabled' in document ) {
            setIsSupported( true )
        }
    }, [] )

    if ( !isSupported ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'pip', label: isPiPActive ? "Exit Picture-in-Picture" : "Picture-in-Picture", icon: icons.pip }}
                onClick={() => { handlePiPToggle( undefined ); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.pip}
            onClick={handlePiPToggle}
            tooltip={isPiPActive ? "Exit Picture-in-Picture" : "Picture-in-Picture"}
            shortcuts={[[shortcut]]}
        />
    )
}

export default PiPToggle