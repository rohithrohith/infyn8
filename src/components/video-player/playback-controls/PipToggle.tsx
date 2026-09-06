import React, { useState, useEffect } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'


const PiPToggle = () => {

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