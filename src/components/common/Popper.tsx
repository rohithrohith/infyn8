// src/components/video-player/Popper.tsx
import React, { useEffect, useRef, useState, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { DEFAULT_VIDEO_PLAYER_CLASSES } from '../../constants/defaults'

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
}


export default function Popper ( { preventPropagation = true, isOpen, onClose, anchorRef, className, children, placement = "top-start", container, offset = 10, position }: PopperProps ) {
    const popperRef = useRef<HTMLDivElement | null>( null )
    const [coords, setCoords] = useState<CSSPositions>( { top: 0, left: 0 } )


    useLayoutEffect( () => {
        if ( !isOpen || !anchorRef.current || !popperRef.current ) return

        const updatePosition = () => {

            if ( position ) {
                return setCoords( position )
            }

            const anchorRect = anchorRef.current!.getBoundingClientRect()
            const popperRect = popperRef.current!.getBoundingClientRect()

            // Absolute baseline offsets considering window scrolling
            const scrollY = window.scrollY
            const scrollX = window.scrollX

            let top = 0
            let left = 0


            switch ( placement ) {
                // --- TOP PLACEMENTS ---
                case 'top':
                    top = anchorRect.top + scrollY - popperRect.height - offset
                    left = anchorRect.left + scrollX + ( anchorRect.width / 2 ) - ( popperRect.width / 2 )
                    console.log( anchorRect, { top, left } )

                    break
                case 'top-start':
                    top = anchorRect.top + scrollY - popperRect.height - offset
                    left = anchorRect.left + scrollX
                    console.log( anchorRect, { top, left } )
                    break
                case 'top-end':
                    top = anchorRect.top + scrollY - popperRect.height - offset
                    left = anchorRect.left + scrollX + anchorRect.width - popperRect.width
                    console.log( anchorRect, { top, left } )
                    break

                // --- BOTTOM PLACEMENTS ---
                case 'bottom':
                    top = anchorRect.bottom + scrollY + offset
                    left = anchorRect.left + scrollX + ( anchorRect.width / 2 ) - ( popperRect.width / 2 )
                    break
                case 'bottom-start':
                    top = anchorRect.bottom + scrollY + offset
                    left = anchorRect.left + scrollX
                    break
                case 'bottom-end':
                    top = anchorRect.bottom + scrollY + offset
                    left = anchorRect.left + scrollX + anchorRect.width - popperRect.width
                    break

                // --- LEFT PLACEMENTS ---
                case 'left':
                    top = anchorRect.top + scrollY + ( anchorRect.height / 2 ) - ( popperRect.height / 2 )
                    left = anchorRect.left + scrollX - popperRect.width - offset
                    break
                case 'left-start':
                    top = anchorRect.top + scrollY
                    left = anchorRect.left + scrollX - popperRect.width - offset
                    break
                case 'left-end':
                    top = anchorRect.bottom + scrollY - popperRect.height
                    left = anchorRect.left + scrollX - popperRect.width - offset
                    break

                // --- RIGHT PLACEMENTS ---
                case 'right':
                    top = anchorRect.top + scrollY + ( anchorRect.height / 2 ) - ( popperRect.height / 2 )
                    left = anchorRect.right + scrollX + offset
                    break
                case 'right-start':
                    top = anchorRect.top + scrollY
                    left = anchorRect.right + scrollX + offset
                    break
                case 'right-end':
                    top = anchorRect.bottom + scrollY - popperRect.height
                    left = anchorRect.right + scrollX + offset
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
    }, [isOpen, anchorRef, placement, position] )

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

    if ( !isOpen ) return null


    return createPortal(
        <div className={DEFAULT_VIDEO_PLAYER_CLASSES.popper.root} >
            <div
                ref={popperRef}
                style={{
                    maxHeight: `calc(100% - ${Math.max( +( coords.top || 0 ), +( coords.bottom || 0 ) ) + 10}px)`,
                    top: coords.top ? typeof coords.top === 'number' ? `${coords.top}px` : coords.top : undefined,
                    left: coords.left ? typeof coords.left === 'number' ? `${coords.left}px` : coords.left : undefined,
                    right: coords.right ? typeof coords.right === 'number' ? `${coords.right}px` : coords.right : undefined,
                    bottom: coords.bottom ? typeof coords.bottom === 'number' ? `${coords.bottom}px` : coords.bottom : undefined,
                }}
                className={`${DEFAULT_VIDEO_PLAYER_CLASSES.popper.wrapper} ${className}`}
            >
                {children}
            </div>
        </div>,
        container ?? document.body
    )
}