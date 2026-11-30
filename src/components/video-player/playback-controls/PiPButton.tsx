import React, { useState, useEffect } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'

interface PiPButtonProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the toggle fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

const PiPButton = ( { variant = 'icon-button', onSelect }: PiPButtonProps ) => {

    const [isSupported, setIsSupported] = useState<boolean>( false )

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const isPiPActive = useVideoPlayerStore( state => state.isPiPActive )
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
                item={{ value: 'pip', label: isPiPActive ? strings.exitPictureInPicture : strings.pictureInPicture, icon: icons.pip }}
                onClick={() => { handlePiPToggle( undefined ); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.pip}
            onClick={handlePiPToggle}
            aria-label={strings.pictureInPicture}
            aria-pressed={isPiPActive}
            tooltip={isPiPActive ? strings.exitPictureInPicture : strings.pictureInPicture}
            shortcutAction="togglePiP"
        />
    )
}

export default PiPButton