import { useVideoPlayerIcons, useVideoPlayerStore, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import type { CenterPlayButtonProps } from '../../../video-player/components'

/** The default `CenterPlayButton`. */
export default function CenterPlayButton ( { playing, togglePlay }: CenterPlayButtonProps ) {
    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const className = useVideoPlayerStore( ( state ) => state.classes.buttons.centeredPlayPauseBtn )

    return (
        <button aria-label={playing ? strings.pause : strings.play} className={className} onClick={togglePlay}>
            {playing ? icons.pause : icons.play}
        </button>
    )
}
