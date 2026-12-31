import { useSyncExternalStore } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { isPictureInPictureSupported } from '../../../media/source'

interface PiPButtonProps {
    variant?: 'icon-button' | 'menu'
    /** Called after the toggle fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

const subscribe = () => () => {}

// Not shown on the server and while hydrating, so the server markup matches.
const isPiPSupportedOnServer = () => false

const PiPButton = ( { variant = 'icon-button', onSelect }: PiPButtonProps ) => {

    const isSupported = useSyncExternalStore( subscribe, isPictureInPictureSupported, isPiPSupportedOnServer )

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const isPiPActive = useVideoPlayerStore( state => state.isPiPActive )
    const handlePiPToggle = useVideoPlayerStore( state => state.actions.handlePiPToggle )

    if ( !isSupported ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: 'pip', label: isPiPActive ? strings.exitPictureInPicture : strings.pictureInPicture, icon: icons.pip }}
                onClick={() => { handlePiPToggle(); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            icon={icons.pip}
            onClick={() => handlePiPToggle()}
            aria-label={strings.pictureInPicture}
            aria-pressed={isPiPActive}
            tooltip={isPiPActive ? strings.exitPictureInPicture : strings.pictureInPicture}
            shortcutAction="togglePiP"
        />
    )
}

export default PiPButton