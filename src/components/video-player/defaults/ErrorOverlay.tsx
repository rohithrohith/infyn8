import { useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import type { ErrorOverlayProps } from '../../../video-player/components'

/** The default `ErrorOverlay`: `strings.playbackError` and a Retry button. */
export default function ErrorOverlay ( { retry }: ErrorOverlayProps ) {
    const strings = useVideoPlayerStrings()
    const classes = useVideoPlayerStore( ( state ) => state.classes.errorOverlay )

    return (
        <div className={classes.root} role="alert">
            <p className={classes.message}>{strings.playbackError}</p>
            <button type="button" className={classes.retryButton} onClick={retry}>{strings.retry}</button>
        </div>
    )
}
