import { useEffect, useMemo, useState } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerLogger, useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import MenuButton from '../../common/MenuButton'
import { loadCastSdk } from '../../../video-player/cast/loadCastSdk'
import { castWindow } from '../../../video-player/cast/castGlobals'

interface CastButtonProps {
    variant?: 'icon-button' | 'menu'
    /** Called after a session request fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

const CastButton = ( props: CastButtonProps ) => {
    const castEnabled = useVideoPlayerStore( ( state ) => state.castEnabled )
    // Nothing Cast-related loads unless the player opted in.
    return castEnabled ? <CastButtonInner {...props} /> : null
}

const CastButtonInner = ( { variant = 'icon-button', onSelect }: CastButtonProps ) => {

    const [isCastReady, setIsCastReady] = useState( false )
    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const playerLogger = useVideoPlayerLogger()
    const logger = useMemo( () => playerLogger.child( 'cast' ), [playerLogger] )

    useEffect( () => {
        let active = true

        loadCastSdk( playerLogger ).then( ( available ) => {
            if ( !active || !available ) return
            const { cast, chrome } = castWindow()
            if ( !cast?.framework || !chrome?.cast ) return

            try {
                // Options must be set before any session can start.
                cast.framework.CastContext.getInstance().setOptions( {
                    receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
                    autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
                } )
                setIsCastReady( true )
            } catch ( error ) {
                logger.warn( 'Failed to set Cast context options', error )
            }
        } )

        return () => { active = false }
    }, [playerLogger, logger] )

    const handleCastClick = () => {
        const framework = castWindow().cast?.framework
        if ( !framework ) return

        try {
            framework.CastContext.getInstance().requestSession()
                .catch( ( error: unknown ) => logger.debug( 'Cast session request ended', error ) )
        } catch ( error ) {
            logger.warn( 'Cast session failed to start', error )
        }
    }

    if ( !isCastReady ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'cast', label: strings.cast, icon: icons.cast }}
                onClick={() => { handleCastClick(); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.cast}
            onClick={handleCastClick}
            aria-label={strings.cast}
            tooltip={strings.cast}
        />
    )
}

export default CastButton
