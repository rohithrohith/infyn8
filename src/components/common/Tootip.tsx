import React, { useState, useRef, useLayoutEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { useVideoPlayerStore } from "../../contexts/VideoPlayerContext"
import { combineClasses, mergeCssClasses } from "../../utilities/mergers"

export interface TooltipProps {
    content: React.ReactNode
    shortcuts?: string[][]
    children: React.ReactElement
    position?: "top" | "bottom" | "left" | "right"
    delay?: number
    className?: string
}

export const Tooltip: React.FC<TooltipProps> = ( {
    content,
    shortcuts = [],
    children,
    position = "top",
    delay = 200,
} ) => {
    const [coords, setCoords] = useState<{ top: number; left: number }>( { top: 0, left: 0 } )
    const [isVisible, setIsVisible] = useState( false )

    const classes = useVideoPlayerStore( state => state.classes )

    const triggerRef = useRef<HTMLDivElement>( null )
    const tooltipRef = useRef<HTMLDivElement>( null )
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>( null )
    const pointerTypeRef = useRef<string | null>( null )
    const longPressFiredRef = useRef( false )
    const touchSettleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>( null )

    const calculatePosition = useCallback( () => {
        if ( !triggerRef.current || !tooltipRef.current ) return

        const triggerRect = triggerRef.current.getBoundingClientRect()
        const tooltipRect = tooltipRef.current.getBoundingClientRect()

        const scrollX = window.scrollX
        const scrollY = window.scrollY

        let top = 0
        let left = 0

        switch ( position ) {
            case "top":
                top = triggerRect.top + scrollY - tooltipRect.height - 8
                left = triggerRect.left + scrollX + triggerRect.width / 2 - tooltipRect.width / 2
                break
            case "bottom":
                top = triggerRect.bottom + scrollY + 8
                left = triggerRect.left + scrollX + triggerRect.width / 2 - tooltipRect.width / 2
                break
            case "left":
                top = triggerRect.top + scrollY + triggerRect.height / 2 - tooltipRect.height / 2
                left = triggerRect.left + scrollX - tooltipRect.width - 8
                break
            case "right":
                top = triggerRect.top + scrollY + triggerRect.height / 2 - tooltipRect.height / 2
                left = triggerRect.right + scrollX + 8
                break
        }

        setCoords( { top, left: Math.max( 10, left ) } )
    }, [] )

    useLayoutEffect( () => {
        if ( isVisible ) {
            calculatePosition()

            const handleReposition = () => calculatePosition()
            window.addEventListener( "resize", handleReposition )
            window.addEventListener( "scroll", handleReposition, true )

            return () => {
                window.removeEventListener( "resize", handleReposition )
                window.removeEventListener( "scroll", handleReposition, true )
            }
        }
    }, [isVisible, position] )

    const showTooltip = () => {
        timeoutRef.current = setTimeout( () => setIsVisible( true ), delay )
    }

    const hideTooltip = () => {
        if ( timeoutRef.current ) clearTimeout( timeoutRef.current )
        setIsVisible( false )
    }

    // Tapping a button gives it native focus, which would otherwise trigger
    // showTooltip() via onFocus below - that's the "tooltip flashes on every
    // tap" bug. Track the pointer type so a touch-caused focus can be told
    // apart from a real keyboard focus; the touch gesture itself is handled
    // by the pointer handlers (long-press-to-reveal) instead.
    const handlePointerDown = ( event: React.PointerEvent ) => {
        if ( touchSettleTimeoutRef.current ) {
            clearTimeout( touchSettleTimeoutRef.current )
            touchSettleTimeoutRef.current = null
        }

        pointerTypeRef.current = event.pointerType
        if ( event.pointerType !== "touch" ) return

        longPressFiredRef.current = false
        timeoutRef.current = setTimeout( () => {
            longPressFiredRef.current = true
            setIsVisible( true )
        }, delay )
    }

    // A real tap also fires a compatibility mouse sequence afterwards
    // (mouseover, mousedown, focus, mouseup, click) so desktop-oriented sites
    // still work on touchscreens. onMouseEnter below would otherwise treat
    // that synthetic mouseover as real hover and show the tooltip anyway -
    // keep pointerTypeRef "touch" for a moment after release to catch it,
    // then let it expire so a genuine later mouse hover on a hybrid
    // (touch + mouse) device isn't blocked forever.
    const handleTouchPointerEnd = ( event: React.PointerEvent ) => {
        if ( event.pointerType !== "touch" ) return

        hideTooltip()
        touchSettleTimeoutRef.current = setTimeout( () => {
            pointerTypeRef.current = null
        }, 500 )
    }

    // A long-press that revealed the tooltip shouldn't also trigger the
    // wrapped button's action - swallow that click in the capture phase,
    // before it reaches the button's own onClick.
    const handleClickCapture = ( event: React.MouseEvent ) => {
        if ( pointerTypeRef.current !== "touch" || !longPressFiredRef.current ) return

        event.preventDefault()
        event.stopPropagation()
        longPressFiredRef.current = false
    }

    const handleMouseEnter = () => {
        if ( pointerTypeRef.current === "touch" ) return
        showTooltip()
    }

    const handleFocus = () => {
        if ( pointerTypeRef.current === "touch" ) return
        showTooltip()
    }

    const handleBlur = () => {
        pointerTypeRef.current = null
        hideTooltip()
    }

    return (
        <>
            <div
                ref={triggerRef}
                className={classes?.tooltip?.triggerWrapper || "infyn8__tooltip-trigger"}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={hideTooltip}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onPointerDown={handlePointerDown}
                onPointerUp={handleTouchPointerEnd}
                onPointerCancel={handleTouchPointerEnd}
                onPointerLeave={handleTouchPointerEnd}
                onClickCapture={handleClickCapture}
            >
                {children}
            </div>

            {isVisible && Boolean( content ) && typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={tooltipRef}
                        role="tooltip"
                        style={{
                            position: "absolute",
                            top: `${coords.top}px`,
                            left: `${coords.left}px`,
                        }}
                        className={combineClasses(
                            classes?.tooltip?.root,
                            classes?.tooltip?.[position],
                        )}
                    >
                        {/* Tooltip Text / JSX Content */}
                        <span className={classes?.tooltip?.content || "infyn8__tooltip-content"}>
                            {content}
                        </span>

                        {/* Shortcuts */}
                        {shortcuts.length > 0 && (
                            <div className={classes?.tooltip?.shortcutsGroup || "infyn8__tooltip-shortcuts"}>
                                {shortcuts.map( ( shortcut, comboIndex ) => (
                                    <React.Fragment key={comboIndex}>
                                        {comboIndex > 0 && (
                                            <span className={classes?.tooltip?.separator || "infyn8__tooltip-separator"}>
                                                or
                                            </span>
                                        )}
                                        <kbd className={classes?.tooltip?.shortcutKeyCombo || "infyn8__tooltip-key-combo"}>
                                            {shortcut.map( ( key, keyIndex ) => (
                                                <span
                                                    key={keyIndex}
                                                    className={classes?.tooltip?.keyBadge || "infyn8__tooltip-key"}
                                                >
                                                    {key}
                                                </span>
                                            ) )}
                                        </kbd>
                                    </React.Fragment>
                                ) )}
                            </div>
                        )}
                    </div>,
                    document.body
                )}
        </>
    )
}