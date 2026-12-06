// src/components/video-player/Popper.tsx
import React, { useEffect, useRef, useState, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { useVideoPlayerStore } from '../../contexts/VideoPlayerContext'
import { combineClasses } from '../../utilities/mergers'

type PopperPlacement =
    | 'top' | 'top-start' | 'top-end'
    | 'bottom' | 'bottom-start' | 'bottom-end'
    | 'left' | 'left-start' | 'left-end'
    | 'right' | 'right-start' | 'right-end'

type CSSPositions = { top?: string | number, bottom?: string | number, left?: string | number, right?: string | number }

interface PopperProps {
    className?: string
    preventPropagation?: boolean
    isOpen: boolean
    onClose: () => void
    anchorRef: React.RefObject<HTMLElement | null>
    children: React.ReactNode
    placement?: PopperPlacement
    container?: HTMLElement
    offset?: number
    position?: CSSPositions
    /** Accessible name of the popup, announced when focus moves into it. */
    label?: string
}


export default function Popper ( { preventPropagation = true, isOpen, onClose, anchorRef, className, children, placement = "top-start", container, offset = 10, position, label }: PopperProps ) {
    const popperRef = useRef<HTMLDivElement | null>( null )
    const [coords, setCoords] = useState<CSSPositions>( { top: 0, left: 0 } )
    const classes = useVideoPlayerStore( ( state ) => state.classes.popper )


    useLayoutEffect( () => {
        if ( !isOpen || !anchorRef.current || !popperRef.current ) return

        const updatePosition = () => {

            if ( position ) {
                return setCoords( position )
            }

            const anchorRect = anchorRef.current!.getBoundingClientRect()
            const popperRect = popperRef.current!.getBoundingClientRect()

            // The wrapper's `position: absolute` containing block is `container` when one is
            // given (it portals there), otherwise the document itself - so measure the anchor
            // relative to whichever element actually establishes that containing block, not
            // always the viewport/page.
            const containerRect = container?.getBoundingClientRect()
            const offsetTop = containerRect ? containerRect.top : -window.scrollY
            const offsetLeft = containerRect ? containerRect.left : -window.scrollX

            let top = 0
            let left = 0

            switch ( placement ) {
                // --- TOP PLACEMENTS ---
                case 'top':
                    top = anchorRect.top - offsetTop - popperRect.height - offset
                    left = anchorRect.left - offsetLeft + ( anchorRect.width / 2 ) - ( popperRect.width / 2 )
                    break
                case 'top-start':
                    top = anchorRect.top - offsetTop - popperRect.height - offset
                    left = anchorRect.left - offsetLeft
                    break
                case 'top-end':
                    top = anchorRect.top - offsetTop - popperRect.height - offset
                    left = anchorRect.left - offsetLeft + anchorRect.width - popperRect.width
                    break

                // --- BOTTOM PLACEMENTS ---
                case 'bottom':
                    top = anchorRect.bottom - offsetTop + offset
                    left = anchorRect.left - offsetLeft + ( anchorRect.width / 2 ) - ( popperRect.width / 2 )
                    break
                case 'bottom-start':
                    top = anchorRect.bottom - offsetTop + offset
                    left = anchorRect.left - offsetLeft
                    break
                case 'bottom-end':
                    top = anchorRect.bottom - offsetTop + offset
                    left = anchorRect.left - offsetLeft + anchorRect.width - popperRect.width
                    break

                // --- LEFT PLACEMENTS ---
                case 'left':
                    top = anchorRect.top - offsetTop + ( anchorRect.height / 2 ) - ( popperRect.height / 2 )
                    left = anchorRect.left - offsetLeft - popperRect.width - offset
                    break
                case 'left-start':
                    top = anchorRect.top - offsetTop
                    left = anchorRect.left - offsetLeft - popperRect.width - offset
                    break
                case 'left-end':
                    top = anchorRect.bottom - offsetTop - popperRect.height
                    left = anchorRect.left - offsetLeft - popperRect.width - offset
                    break

                // --- RIGHT PLACEMENTS ---
                case 'right':
                    top = anchorRect.top - offsetTop + ( anchorRect.height / 2 ) - ( popperRect.height / 2 )
                    left = anchorRect.right - offsetLeft + offset
                    break
                case 'right-start':
                    top = anchorRect.top - offsetTop
                    left = anchorRect.right - offsetLeft + offset
                    break
                case 'right-end':
                    top = anchorRect.bottom - offsetTop - popperRect.height
                    left = anchorRect.right - offsetLeft + offset
                    break
            }

            setCoords( { top, left } )
        }

        // Run positioning logic
        updatePosition()

        // Re-adjust positioning if screen dimensions warp or resize
        window.addEventListener( 'resize', updatePosition )
        window.addEventListener( 'scroll', updatePosition, true ) // Catch nested container scrolls

        return () => {
            window.removeEventListener( 'resize', updatePosition )
            window.removeEventListener( 'scroll', updatePosition, true )
        }
    }, [isOpen, anchorRef, placement, position, container, offset] )

    useEffect( () => {
        if ( !isOpen ) return

        const handleClickOutside = ( event: MouseEvent ) => {
            const target = event.target as Node
            if ( !anchorRef.current?.contains( target ) && !popperRef.current?.contains( target ) ) {
                event.preventDefault()
                if ( preventPropagation )
                    event.stopPropagation()
                onClose()
            }
        }

        document.addEventListener( 'click', handleClickOutside, true )
        return () => document.removeEventListener( 'click', handleClickOutside, true )
    }, [isOpen, onClose, anchorRef, preventPropagation] )

    // No `document` on the server; nothing to portal into there.
    const target = container ?? ( typeof document === 'undefined' ? null : document.body )
    if ( !isOpen || !target ) return null


    return createPortal(
        <div className={classes.root} >
            <div
                ref={popperRef}
                role="dialog"
                aria-label={label}
                style={{
                    maxHeight: `calc(100% - ${Math.max( +( coords.top || 0 ), +( coords.bottom || 0 ) ) + 10}px)`,
                    top: coords.top ? typeof coords.top === 'number' ? `${coords.top}px` : coords.top : undefined,
                    left: coords.left ? typeof coords.left === 'number' ? `${coords.left}px` : coords.left : undefined,
                    right: coords.right ? typeof coords.right === 'number' ? `${coords.right}px` : coords.right : undefined,
                    bottom: coords.bottom ? typeof coords.bottom === 'number' ? `${coords.bottom}px` : coords.bottom : undefined,
                }}
                className={combineClasses( classes.wrapper, className )}
            >
                {children}
            </div>
        </div>,
        target
    )
}