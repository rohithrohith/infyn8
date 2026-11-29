import React, { useEffect, useMemo, useState } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerLogger } from '../../../contexts/VideoPlayerContext'
import MenuButton from '../../common/MenuButton'
import { ICONS } from '../../../constants/icons'

// Extend the global Window interface to include Chrome and Cast properties

declare global {
    interface Window {
        __onGCastApiAvailable: ( isAvailable: boolean ) => void
        cast: any
        chrome: any
    }
}

interface CastToggleProps {
    variant?: 'icon-button' | 'menu'
    /** Called after a session request fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

const CastToggle = ( { variant = 'icon-button', onSelect }: CastToggleProps ) => {

    const [isCastReady, setIsCastReady] = useState( false )
    const playerLogger = useVideoPlayerLogger()
    const logger = useMemo( () => playerLogger.child( 'cast' ), [playerLogger] )

    // Helper function to safely initialize options
    const initializeCastOptions = (): boolean => {
        if ( !window.cast?.framework || !window.chrome?.cast ) {
            return false
        }

        try {
            const castContext = window.cast.framework.CastContext.getInstance()

            // Crucial Step: Options MUST be passed before any session can start
            castContext.setOptions( {
                receiverApplicationId: window.chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
                autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
            } )

            return true
        } catch ( error ) {
            logger.warn( "Failed to set Cast context options", error )
            return false
        }
    }

    useEffect( () => {
        // 1. Assign the global callback for when Google's SDK asynchronously finishes loading
        window.__onGCastApiAvailable = ( isAvailable: boolean ) => {
            if ( isAvailable ) {
                const success = initializeCastOptions()
                if ( success ) setIsCastReady( true )
            }
        }

        // 2. Immediate check if the script already loaded before this component mounted
        if ( window.cast?.framework && window.chrome?.cast ) {
            const success = initializeCastOptions()
            if ( success ) setIsCastReady( true )
        }
    }, [] )

    const handleCastClick = () => {
        if ( !isCastReady || !window.cast?.framework ) {
            logger.warn( "Cast context is not ready yet." )
            return
        }

        try {
            const castContext = window.cast.framework.CastContext.getInstance()
            castContext.requestSession() // This will no longer throw the error
        } catch ( error ) {
            logger.warn( "Cast session failed to start", error )
        }
    }

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'cast', label: 'Cast', icon: ICONS.cast }}
                onClick={() => { handleCastClick(); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={ICONS.cast}
            onClick={handleCastClick}
        />
        // <button>
        //     <google-cast-launcher style={{ display: 'inline-block', width: '24px', height: '24px', cursor: 'pointer' }} />
        // </button>
    )
}

export default CastToggle