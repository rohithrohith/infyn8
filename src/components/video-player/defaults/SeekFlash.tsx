import { useVideoPlayerIcons, useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { formatPlayerString } from '../../../video-player/strings'
import type { SeekFlashProps } from '../../../video-player/components'

/** The default `SeekFlash`: the seek icon and amount on the side that was seeked. */
export default function SeekFlash ( { side, amount }: SeekFlashProps ) {
    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const classes = useVideoPlayerStore( ( state ) => state.classes.seekFlash )

    return (
        <div className={`${classes.root} ${side === 'left' ? classes.left : classes.right}`} aria-hidden="true">
            <span className={classes.icon}>
                {side === 'left' ? icons.seekBackward : icons.seekForward}
            </span>
            <span className={classes.label}>
                {formatPlayerString( strings, side === 'left' ? 'seekFlashBackward' : 'seekFlashForward', { seconds: amount } )}
            </span>
        </div>
    )
}
