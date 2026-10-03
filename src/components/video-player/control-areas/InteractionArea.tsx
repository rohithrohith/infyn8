import { useEffect, useRef, useState } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useIsTouchDevice } from '../../../core/useIsTouchDevice'
import CustomCaptionRenderer from '../captions/CustomCaptionRenderer'
import LayoutGroupRenderer from './LayoutGroupRenderer'
import { getClientX, isDoubleTap, resolveTapSide, TapRecord, TapSide } from '../../../utilities/video-player/helpers'

// Gap allowed between two taps on the same side to count as one double-tap.
const DOUBLE_TAP_WINDOW_MS = 300
// Gap allowed between consecutive double-taps on the same side to keep escalating the streak.
const STREAK_WINDOW_MS = 1000
// Ceiling on the streak multiplier (3x seekStep), matching the mobile double-tap convention this mirrors.
const STREAK_MULTIPLIER_CAP = 3
// How long the seek-amount indicator stays on screen after a double-tap seek.
const SEEK_FLASH_DISPLAY_MS = 600

interface SeekStreak {
    side: TapSide
    multiplier: number
    lastSeekAt: number
}

interface SeekFlash {
    side: TapSide
    amount: number
}

const InteractionArea = () => {

    const isBuffering = useVideoPlayerStore( ( state ) => state.isBuffering )
    const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
    const icons = useVideoPlayerStore( ( state ) => state.icons )
    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const seekStep = useVideoPlayerStore( ( state ) => state.seekStep )
    const interactionAreaLayout = useVideoPlayerStore( ( state ) => state.layout.interactionArea )

    const actions = useVideoPlayerStore( ( state ) => state.actions )
    const { togglePlay, seekPlusTen, seekMinusTen, eventHandlers: { handleInteractionAreaTap } } = actions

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

    // Render-time gate for the centered button: a device-level signal (no
    // hover-capable pointer at all) is the right call for deciding whether
    // this element exists, same precedent as feature 9's touch-only CSS.
    const isTouchDevice = useIsTouchDevice()

    // A custom playPause.component bypasses the touch-only gate (full override); the
    // built-in button stays mobile-only, per current-feature.md's inheritance table.
    const playPauseVisible = playPauseSlot?.enabled !== false && ( playPauseSlot?.component ? true : isTouchDevice )

    // Per-gesture gate for the click branch below: must agree with the
    // store's own handlePointerEnter touch guard, which checks the actual
    // event's pointerType - not the device-level signal above. On a hybrid
    // touch+mouse device (e.g. a touchscreen laptop) those two disagree, so
    // the click branch needs its own per-event read, same pattern as
    // Tootip.tsx's long-press pointerType tracking.
    const lastPointerTypeRef = useRef<string | null>( null )
    const lastPointerXRef = useRef<number>( 0 )

    // Double-tap detection (is this click the second tap of a pair?) and the
    // escalating same-side streak (feature 11d) are tracked separately: a
    // fired double-tap resets the former but not the latter.
    const lastTapRef = useRef<TapRecord | null>( null )
    const streakRef = useRef<SeekStreak | null>( null )
    const pendingTapTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>( undefined )

    // Transient indicator shown on a double-tap seek - plain React state, since it
    // needs to re-render with new text/side rather than just toggling a DOM class.
    const [seekFlash, setSeekFlash] = useState<SeekFlash | null>( null )
    const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>( undefined )

    const seekFlashVisible = seekFlash !== null && seekFlashSlot?.enabled !== false

    useEffect( () => {
        return () => {
            if ( pendingTapTimeoutRef.current !== undefined ) {
                clearTimeout( pendingTapTimeoutRef.current )
            }
            if ( flashTimeoutRef.current !== undefined ) {
                clearTimeout( flashTimeoutRef.current )
            }
        }
    }, [] )

    return (
        <div
            tabIndex={0}
            role="button"
            data-buf-ren-interaction-area
            onPointerDown={( event ) => {
                lastPointerTypeRef.current = event.pointerType
                lastPointerXRef.current = getClientX( event )
            }}
            onClick={( event ) => {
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

                    if ( side === 'right' ) seekPlusTen( multiplier )
                    else seekMinusTen( multiplier )

                    streakRef.current = { side, multiplier, lastSeekAt: currentTap.time }
                    lastTapRef.current = null

                    if ( flashTimeoutRef.current !== undefined ) clearTimeout( flashTimeoutRef.current )
                    setSeekFlash( { side, amount: seekStep * multiplier } )
                    flashTimeoutRef.current = setTimeout( () => {
                        setSeekFlash( null )
                        flashTimeoutRef.current = undefined
                    }, SEEK_FLASH_DISPLAY_MS )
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
            }}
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

            {playPauseVisible && ( playPauseSlot?.component
                ? <LayoutGroupRenderer components={[playPauseSlot.component]} />
                : (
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
                ) )}

            {captionsOverlayVisible && ( captionsOverlaySlot?.component
                ? <LayoutGroupRenderer components={[captionsOverlaySlot.component]} />
                : <CustomCaptionRenderer /> )}
        </div>
    )
}

export default InteractionArea