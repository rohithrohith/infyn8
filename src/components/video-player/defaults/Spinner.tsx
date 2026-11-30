import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'

/** The default `Spinner`: a CSS ring (`classes.interactionArea.bufferLoader`). */
export default function Spinner () {
    const className = useVideoPlayerStore( ( state ) => state.classes.interactionArea.bufferLoader )
    return <div className={className}></div>
}
