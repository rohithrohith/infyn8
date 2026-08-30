import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import CustomCaptionRenderer from '../captions/CustomCaptionRenderer'

const InteractionArea = () => {

    const isBuffering = useVideoPlayerStore( ( state ) => state.isBuffering )
    const classes = useVideoPlayerStore( ( state ) => state.classes )

    const { togglePlay } = useVideoPlayerStore( ( state ) => state.actions )

    return (
        <div
            tabIndex={0}
            role="button"
            onClick={() => togglePlay()}
            className={classes.defaultInteractionArea}
        >

            {isBuffering && <div className={classes.bufferLoader}></div>}

            <CustomCaptionRenderer />
        </div>
    )
}

export default InteractionArea