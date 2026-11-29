import { useEffect, useRef } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import CustomCaptionRenderer from '../captions/CustomCaptionRenderer'
import LayoutGroupRenderer from './LayoutGroupRenderer'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'
import { getClientX, isDoubleTap, resolveTapSide, TapRecord, TapSide } from '../../../utilities/video-player/helpers'

// Gap allowed between two taps on the same side to count as one double-tap.
const DOUBLE_TAP_WINDOW_MS = 300
// Gap allowed between consecutive double-taps on the same side to keep escalating the streak.
const STREAK_WINDOW_MS = 1000
// Ceiling on the streak multiplier (3x seekStep), matching the mobile double-tap convention this mirrors.
const STREAK_MULTIPLIER_CAP = 3

interface SeekStreak {
    side: TapSide
    multiplier: number
    lastSeekAt: number
}

const InteractionArea = () => {

    const isBuffering = useVideoPlayerStore( ( state ) => state.isBuffering )
    const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
    const icons = useVideoPlayerStore( ( state ) => state.icons )
    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const interactionAreaLayout = useVideoPlayerStore( ( state ) => state.layout.interactionArea )
    const seekFlash = useVideoPlayerStore( ( state ) => state.seekFlash )

    const actions = useVideoPlayerStore( ( state ) => state.actions )
    const { toggleFullScreen, togglePlay, seekPlusTen, seekMinusTen, triggerSeekFlash, eventHandlers: { handleInteractionAreaTap } } = actions

    // See current-feature.md's inheritance table: bufferLoader/seekFlash are transient and
    // keep their built-in trigger even when overridden; playPause/captionsOverlay don't.
    const bufferLoaderSlot = interactionAreaLayout?.bufferLoader
    const seekFlashSlot = interactionAreaLayout?.seekFlash
    const playPauseSlot = interactionAreaLayout?.playPause
    const captionsOverlaySlot = interactionAreaLayout?.captionsOverlay
    const leftSeekBlockSlot = interactionAreaLayout?.leftSeekBlock
    const rightSeekBlockSlot = interactionAreaLayout?.rightSeekBlock

    const bufferLoaderVisible = isBuffering && bufferLoaderSlot?.enabled !== false
    const captionsOverlayVisible = captionsOverlaySlot?.enabled !== false
    const leftSeekBlockVisible = !!leftSeekBlockSlot?.component && leftSeekBlockSlot.enabled !== false
    const rightSeekBlockVisible = !!rightSeekBlockSlot?.component && rightSeekBlockSlot.enabled !== false

    // device detector for interaction flow management
    const isTouchDevice = useIsTouchDevice()

    // A custom playPause.component bypasses the touch-only
    const playPauseVisible = playPauseSlot?.enabled !== false && ( playPauseSlot?.component ? true : isTouchDevice )

    // long-press pointerType tracking.
    const lastPointerTypeRef = useRef<string | null>( null )
    const lastPointerXRef = useRef<number>( 0 )

    // Double-tap detection (is this click the second tap of a pair?) and the
    // escalating same-side streak are tracked separately: 
    // A fired double-tap resets the former but not the latter.
    const lastTapRef = useRef<TapRecord | null>( null )
    const streakRef = useRef<SeekStreak | null>( null )
    const pendingTapTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>( undefined )

    const seekFlashVisible = seekFlash !== null && seekFlashSlot?.enabled !== false

    const handleDoubleClickOnInteractiveArea = ( event: React.MouseEvent ) => {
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
            data-infyn8-interaction-area
            onPointerDown={( event ) => {
                lastPointerTypeRef.current = event.pointerType
                lastPointerXRef.current = getClientX( event )
            }}
            onDoubleClick={handleDoubleClickOnInteractiveArea}
            onClick={handleClickOnInteractiveArea}
            className={classes.defaultInteractionArea}
        >

            {bufferLoaderVisible && ( bufferLoaderSlot?.component
                ? <LayoutGroupRenderer components={[bufferLoaderSlot.component]} />
                : <div className={classes.bufferLoader}></div> )}

            {seekFlashVisible && seekFlash && ( seekFlashSlot?.component
                ? <LayoutGroupRenderer components={[seekFlashSlot.component]} />
                : (
                    <div
                        className={`${classes.seekFlash.root} ${seekFlash.side === 'left' ? classes.seekFlash.left : classes.seekFlash.right}`}
                        aria-hidden="true"
                    >
                        <span className={classes.seekFlash.icon}>
                            {seekFlash.side === 'left' ? icons.seekBackward : icons.seekForward}
                        </span>
                        <span className={classes.seekFlash.label}>
                            {seekFlash.side === 'left' ? '-' : '+'}{seekFlash.amount}s
                        </span>
                    </div>
                ) )}

            {leftSeekBlockVisible && leftSeekBlockSlot?.component && (
                <div className={classes.seekBlockLeft}>
                    <LayoutGroupRenderer components={[leftSeekBlockSlot.component]} />
                </div>
            )}

            {rightSeekBlockVisible && rightSeekBlockSlot?.component && (
                <div className={classes.seekBlockRight}>
                    <LayoutGroupRenderer components={[rightSeekBlockSlot.component]} />
                </div>
            )}

            {!bufferLoaderVisible && playPauseVisible && ( playPauseSlot?.component
                ? <LayoutGroupRenderer components={[playPauseSlot.component]} />
                : (
                    <button
                        aria-label={isPlaying ? strings.pause : strings.play}
                        className={classes.buttons.centeredPlayPauseBtn}
                        onClick={( event ) => {
                            event.stopPropagation()
                            togglePlay()
                        }}
                    >
                        {isPlaying ? icons.pause : icons.play}
                    </button>
                ) )}

            {captionsOverlayVisible && ( captionsOverlaySlot?.component
                ? <LayoutGroupRenderer components={[captionsOverlaySlot.component]} />
                : <CustomCaptionRenderer /> )}
        </div>
    )
}

export default InteractionArea