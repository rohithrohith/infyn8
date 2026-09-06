import React, { useState, useEffect } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

interface PipToggleProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the toggle fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

const PiPToggle = ( { variant = 'icon-button', onSelect }: PipToggleProps ) => {

    const [isSupported, setIsSupported] = useState<boolean>( false )

    const videoElement = useVideoPlayerStore( state => state.videoElement )
    const isPiPActive = useVideoPlayerStore( state => state.isPiPActive )
    const icons = useVideoPlayerStore( state => state.icons )
    const shortcut = useKeyBindingLabel( 'togglePiP' )
    const { handlePiPToggle, setIsPiPActive } = useVideoPlayerStore( useShallow( state => ( {
        handlePiPToggle: state.actions.handlePiPToggle,
        setIsPiPActive: state.actions.setIsPiPActive,
    } ) ) )

    useEffect( () => {
        if ( typeof document !== 'undefined' && 'pictureInPictureEnabled' in document ) {
            setIsSupported( true )
        }
    }, [] )

    // Keep state synchronized if PiP is closed via browser UI (e.g. 'X' button on the floating window)
    useEffect( () => {
        if ( !videoElement ) return

        const onEnterPiP = () => setIsPiPActive( true )
        const onLeavePiP = () => setIsPiPActive( false )

        videoElement.addEventListener( 'enterpictureinpicture', onEnterPiP )
        videoElement.addEventListener( 'leavepictureinpicture', onLeavePiP )

        return () => {
            videoElement.removeEventListener( 'enterpictureinpicture', onEnterPiP )
            videoElement.removeEventListener( 'leavepictureinpicture', onLeavePiP )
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