import { useRef } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import CustomCaptionRenderer from '../captions/CustomCaptionRenderer'

const InteractionArea = () => {

    const isBuffering = useVideoPlayerStore( ( state ) => state.isBuffering )
    const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
    const icons = useVideoPlayerStore( ( state ) => state.icons )
    const classes = useVideoPlayerStore( ( state ) => state.classes )

    const actions = useVideoPlayerStore( ( state ) => state.actions )
    const { togglePlay, eventHandlers: { handleInteractionAreaTap } } = actions

    // Render-time gate for the centered button: a device-level signal (no
    // hover-capable pointer at all) is the right call for deciding whether
    // this element exists, same precedent as feature 9's touch-only CSS.
    const isTouchDevice = useIsTouchDevice()

    // Per-gesture gate for the click branch below: must agree with the
    // store's own handlePointerEnter touch guard, which checks the actual
    // event's pointerType - not the device-level signal above. On a hybrid
    // touch+mouse device (e.g. a touchscreen laptop) those two disagree, so
    // the click branch needs its own per-event read, same pattern as
    // Tootip.tsx's long-press pointerType tracking.
    const lastPointerTypeRef = useRef<string | null>( null )

    return (
        <div
            tabIndex={0}
            role="button"
            data-buf-ren-interaction-area
            onPointerDown={( event ) => {
                lastPointerTypeRef.current = event.pointerType
            }}
            onClick={() => {
                if ( lastPointerTypeRef.current === 'touch' ) {
                    handleInteractionAreaTap()
                } else {
                    togglePlay()
                }
            }}
            className={classes.defaultInteractionArea}
        >

            {isBuffering && <div className={classes.bufferLoader}></div>}

            {isTouchDevice && (
                <button
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className={classes.buttons.centeredPlayPauseBtn}
                    onClick={( event ) => {
                        event.stopPropagation()
                        togglePlay()
                    }}
                >
                    {isPlaying ? icons.pause : icons.play}
                </button>
            )}

            <CustomCaptionRenderer />
        </div>
    )
}

export default InteractionArea