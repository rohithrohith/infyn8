import { useEffect, useRef } from 'react'
import { useVideoPlayerStore, useVideoPlayerComponents, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import CustomCaptionRenderer from '../captions/CustomCaptionRenderer'
import DefaultSpinner from '../defaults/Spinner'
import DefaultSeekFlash from '../defaults/SeekFlash'
import DefaultCenterPlayButton from '../defaults/CenterPlayButton'
import { getClientX, isDoubleTap, resolveTapSide, type TapRecord, type TapSide } from '../../../utilities/video-player/helpers'
import { INTERACTION_AREA_ATTRIBUTE } from '../../../video-player/keyboard/guard'

// Gap allowed between two taps on the same side to count as one double-tap.
const DOUBLE_TAP_WINDOW_MS = 300
// Gap allowed between consecutive double-taps on the same side to keep escalating the streak.
const STREAK_WINDOW_MS = 1000
// Ceiling on the streak multiplier (3x seekStep), matching the mobile double-tap convention this mirrors.
const STREAK_MULTIPLIER_CAP = 3

// Layout-neutral wrapper for the centered button: a click on it must not also reach the area's own click handler.
const CONTENTS = { display: 'contents' } as const
const stopPropagation = ( event: React.MouseEvent ) => event.stopPropagation()

interface SeekStreak {
    side: TapSide
    multiplier: number
    lastSeekAt: number
}

const InteractionArea = () => {

    const {
        Spinner = DefaultSpinner,
        SeekFlash = DefaultSeekFlash,
        CenterPlayButton = DefaultCenterPlayButton,
    } = useVideoPlayerComponents()
    const strings = useVideoPlayerStrings()
    const isBuffering = useVideoPlayerStore( ( state ) => state.isBuffering )
    const hasError = useVideoPlayerStore( ( state ) => state.error !== null )
    const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const interactionAreaLayout = useVideoPlayerStore( ( state ) => state.layout.interactionArea )
    const seekFlash = useVideoPlayerStore( ( state ) => state.seekFlash )

    const actions = useVideoPlayerStore( ( state ) => state.actions )
    const { toggleFullScreen, togglePlay, seekPlusTen, seekMinusTen, triggerSeekFlash, eventHandlers: { handleInteractionAreaTap } } = actions

    // The error overlay takes over: no spinner or centered button behind it.
    const bufferLoaderVisible = !hasError && isBuffering && interactionAreaLayout?.bufferLoader?.enabled !== false
    const captionsVisible = interactionAreaLayout?.captions?.enabled !== false

    // device detector for interaction flow management
    const isTouchDevice = useIsTouchDevice()

    // The centered button is touch-only: desktop clicks the area itself.
    const playPauseVisible = !hasError && isTouchDevice && interactionAreaLayout?.playPause?.enabled !== false

    // long-press pointerType tracking.
    const lastPointerTypeRef = useRef<string | null>( null )
    const lastPointerXRef = useRef<number>( 0 )

    // Double-tap detection (is this click the second tap of a pair?) and the
    // escalating same-side streak are tracked separately: 
    // A fired double-tap resets the former but not the latter.
    const lastTapRef = useRef<TapRecord | null>( null )
    const streakRef = useRef<SeekStreak | null>( null )
    const pendingTapTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>( undefined )

    const seekFlashVisible = seekFlash !== null && interactionAreaLayout?.seekFlash?.enabled !== false

    const handleDoubleClickOnInteractiveArea = () => {
        if ( lastPointerTypeRef.current !== 'touch' ) {
            toggleFullScreen()
            return
        }
    }

    const handleClickOnInteractiveArea = ( event: React.MouseEvent ) => {
        if ( lastPointerTypeRef.current !== 'touch' ) {
            togglePlay()
            return
        }

        const rect = event.currentTarget.getBoundingClientRect()
        const side = resolveTapSide( lastPointerXRef.current, rect.left, rect.width )
        const currentTap: TapRecord = { side, time: Date.now() }

        if ( isDoubleTap( lastTapRef.current, currentTap, DOUBLE_TAP_WINDOW_MS ) ) {
            if ( pendingTapTimeoutRef.current !== undefined ) {
                clearTimeout( pendingTapTimeoutRef.current )
                pendingTapTimeoutRef.current = undefined
            }

            const streak = streakRef.current
            const multiplier = streak && streak.side === side && currentTap.time - streak.lastSeekAt <= STREAK_WINDOW_MS
                ? Math.min( streak.multiplier + 1, STREAK_MULTIPLIER_CAP )
                : 1

            const appliedDelta = side === 'right' ? seekPlusTen( multiplier, 'button' ) : seekMinusTen( multiplier, 'button' )

            streakRef.current = { side, multiplier, lastSeekAt: currentTap.time }
            lastTapRef.current = null

            if ( appliedDelta > 0 ) triggerSeekFlash( side, Math.round( appliedDelta ) )
            return
        }

        if ( streakRef.current && streakRef.current.side !== side ) {
            streakRef.current = null
        }

        lastTapRef.current = currentTap
        pendingTapTimeoutRef.current = setTimeout( () => {
            handleInteractionAreaTap()
            pendingTapTimeoutRef.current = undefined
        }, DOUBLE_TAP_WINDOW_MS )
    }

    useEffect( () => {
        return () => {
            if ( pendingTapTimeoutRef.current !== undefined ) {
                clearTimeout( pendingTapTimeoutRef.current )
            }
        }
    }, [] )

    return (
        <div
            tabIndex={0}
            role="button"
            aria-label={isPlaying ? strings.pauseVideo : strings.playVideo}
            {...{ [INTERACTION_AREA_ATTRIBUTE]: '' }}
            onPointerDown={( event ) => {
                lastPointerTypeRef.current = event.pointerType
                lastPointerXRef.current = getClientX( event )
            }}
            onDoubleClick={handleDoubleClickOnInteractiveArea}
            onClick={handleClickOnInteractiveArea}
            className={classes.interactionArea.root}
        >

            {bufferLoaderVisible && <Spinner />}

            {seekFlashVisible && seekFlash && <SeekFlash side={seekFlash.side} amount={seekFlash.amount} />}

            {!bufferLoaderVisible && playPauseVisible && (
                <div style={CONTENTS} onClick={stopPropagation}>
                    <CenterPlayButton playing={isPlaying} togglePlay={togglePlay} />
                </div>
            )}

            {captionsVisible && <CustomCaptionRenderer />}
        </div>
    )
}

export default InteractionArea