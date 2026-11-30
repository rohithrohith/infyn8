import { useVideoPlayerComponents, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useVideoPlayerState } from '../../../core/useVideoPlayerState'
import DefaultErrorOverlay from '../defaults/ErrorOverlay'
import DefaultStartOverlay from '../defaults/StartOverlay'

/** `components.ErrorOverlay` after a media error, else `components.StartOverlay` until the source first plays. */
export default function PlaybackOverlays ( { poster }: { poster: string | undefined } ) {
    const { ErrorOverlay = DefaultErrorOverlay, StartOverlay = DefaultStartOverlay } = useVideoPlayerComponents()
    const error = useVideoPlayerState( ( state ) => state.error )
    const hasStarted = useVideoPlayerStore( ( state ) => state.hasStarted )
    const { retry, play } = useVideoPlayerStore( ( state ) => state.actions )

    if ( error ) return <ErrorOverlay error={error} retry={retry} />
    if ( !hasStarted ) return <StartOverlay poster={poster} play={play} />
    return null
}
