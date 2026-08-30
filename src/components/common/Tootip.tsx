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

    return (
        <>
            <div
                ref={triggerRef}
                className={classes?.tooltip?.triggerWrapper || "buf-ren__tooltip-trigger"}
                onMouseEnter={showTooltip}
                onMouseLeave={hideTooltip}
                onFocus={showTooltip}
                onBlur={hideTooltip}
            >
                {children}
            </div>

            {isVisible && Boolean( content ) &&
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
                        <span className={classes?.tooltip?.content || "buf-ren__tooltip-content"}>
                            {content}
                        </span>

                        {/* Shortcuts */}
                        {shortcuts.length > 0 && (
                            <div className={classes?.tooltip?.shortcutsGroup || "buf-ren__tooltip-shortcuts"}>
                                {shortcuts.map( ( shortcut, comboIndex ) => (
                                    <React.Fragment key={comboIndex}>
                                        {comboIndex > 0 && (
                                            <span className={classes?.tooltip?.separator || "buf-ren__tooltip-separator"}>
                                                or
                                            </span>
                                        )}
                                        <kbd className={classes?.tooltip?.shortcutKeyCombo || "buf-ren__tooltip-key-combo"}>
                                            {shortcut.map( ( key, keyIndex ) => (
                                                <span
                                                    key={keyIndex}
                                                    className={classes?.tooltip?.keyBadge || "buf-ren__tooltip-key"}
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