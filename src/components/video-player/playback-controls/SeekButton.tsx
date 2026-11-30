import VideoPlayerButton from '../VideoPlayerButton'
import MenuButton from '../../common/MenuButton'
import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import { formatPlayerString } from '../../../video-player/strings'

export interface SeekButtonProps {
    /** Which way one press seeks, by the player's `seekStep`. */
    direction: 'forward' | 'backward'
    variant?: 'icon-button' | 'menu'
    /** Called after the seek fires, when rendered as a menu row (e.g. to close the menu). */
    onSelect?: () => void
}

export default function SeekButton ( { direction, variant = 'icon-button', onSelect }: SeekButtonProps ) {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const { seekStep, options, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        seekStep: state.seekStep,
        options: state.options,
        actions: state.actions,
    } ) ) )

    const forward = direction === 'forward'
    const action = forward ? 'seekForward' : 'seekBackward'
    const seek = () => forward ? actions.seekPlusTen( 1, 'button' ) : actions.seekMinusTen( 1, 'button' )

    if ( ( forward ? options?.seekPlus10 : options?.seekMinus10 ) === false ) return null

    if ( variant === 'menu' ) {
        return (
            <MenuButton
                item={{ value: action, label: formatPlayerString( strings, `${action}Short`, { seconds: seekStep } ), icon: icons[action] }}
                onClick={() => { seek(); onSelect?.() }}
            />
        )
    }

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons[action]}
            onClick={seek}
            aria-label={formatPlayerString( strings, action, { seconds: seekStep } )}
            tooltip={formatPlayerString( strings, `${action}Short`, { seconds: seekStep } )}
            shortcutAction={action}
        />
    )
}
