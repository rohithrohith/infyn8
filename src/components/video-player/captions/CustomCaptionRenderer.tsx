// components/video-player/CustomCaptionRenderer.tsx
import React, { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { getClientX, getClientY, sanitizeCueHtml } from '../../../utilities/video-player/helpers'

type DragEvent = React.PointerEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>

export default function CustomCaptionRenderer () {
    // 1. Locally compute active cues to keep store footprint small and fast
    const [activeCues, setActiveCues] = useState<string[]>( [] )

    const grabOffsetRef = useRef<{ x: number, y: number }>( { x: 0, y: 0 } )
    const captionsContainerRef = useRef<HTMLDivElement>( null )
    const captionsRootRef = useRef<HTMLDivElement>( null )
    const [isDragging, setIsDragging] = useState( false )

    const { videoElement, activeTrack, isEditingCaptionStyles, classes, areCaptionsEnabled } = useVideoPlayerStore(
        useShallow( ( state ) => ( {
            isEditingCaptionStyles: state.isEditingCaptionStyles,
            areCaptionsEnabled: state.areCaptionsEnabled,
            videoElement: state.videoElement,
            activeTrack: state.activeTrack,
            classes: state.classes,
        } ) )
    )

    const resetCaptionsPosition = () => {
        if ( !captionsRootRef.current || !captionsContainerRef.current ) return
        const boundaryRect = captionsRootRef.current.getBoundingClientRect()
        const containerRect = captionsContainerRef.current.getBoundingClientRect()
        captionsContainerRef.current.style.left = `${( boundaryRect.width - containerRect.width ) / 2}px`
        captionsContainerRef.current.style.top = `${boundaryRect.height - 20}px`
    }

    const handleDragStart = ( event: DragEvent ) => {
        event.preventDefault()
        event.stopPropagation()

        if ( !captionsContainerRef.current ) return

        const posX = getClientX( event )
        const posY = getClientY( event )

        const containerRect = captionsContainerRef.current.getBoundingClientRect()

        // Calculate where the cursor is relative to the container's left edge
        grabOffsetRef.current = {
            x: posX - containerRect.left,
            y: posY - containerRect.top
        }
        setIsDragging( true )
    }

    const handleDrag = ( event: DragEvent ) => {
        if ( !isDragging || !captionsRootRef.current || !captionsContainerRef.current ) return

        const posX = getClientX( event )
        const posY = getClientY( event )

        const boundaryRect = captionsRootRef.current.getBoundingClientRect()
        const containerRect = captionsContainerRef.current.getBoundingClientRect()

        let targetX = posX - boundaryRect.left - grabOffsetRef.current.x + ( containerRect.width / 2 )
        let targetY = posY - boundaryRect.top - grabOffsetRef.current.y + containerRect.height

        const minX = 20 + ( containerRect.width / 2 )
        const maxX = boundaryRect.width - ( containerRect.width / 2 ) - 20

        const minY = 20
        const maxY = boundaryRect.height - 20


        // Clamp target positions securely within the boundaries of video
        if ( targetX < minX ) targetX = minX
        if ( targetX > maxX ) targetX = maxX
        if ( targetY < minY ) targetY = minY
        if ( targetY > maxY ) targetY = maxY

        // Update the positioning properties directly
        captionsContainerRef.current.style.left = `${targetX}px`
        captionsContainerRef.current.style.top = `${targetY}px`
    }

    const handleDragEnd = ( event: DragEvent ) => {

        event.preventDefault()
        event.stopPropagation()

        setIsDragging( false )
    }

    // Encapsulated Subtitle Engine Sync Lifecycle
    useEffect( () => {
        if ( !videoElement || activeTrack === null ) {
            setActiveCues( [] )
            return
        }

        // Locate the target subtitle or caption engine matching the selected token
        const activeNativeTrack = Array.from( videoElement.textTracks ).find(
            ( t ) => t.id === activeTrack || t.label === activeTrack || t.language === activeTrack
        )


        if ( !activeNativeTrack ) {
            setActiveCues( [] )
            return
        }

        const handleCueMutation = () => {

            if ( !activeNativeTrack.activeCues ) {
                setActiveCues( [] )
                return
            }

            // Extract ongoing text payloads from active VTT tracks, sanitized to the
            // WebVTT-safe tag allowlist before this ever reaches dangerouslySetInnerHTML
            const lines = Array.from( activeNativeTrack.activeCues ).map(
                ( cue ) => sanitizeCueHtml( ( cue as VTTCue ).text )
            )
            setActiveCues( lines )
        }

        // Attach event listener directly onto the target track mapping frame
        activeNativeTrack.addEventListener( 'cuechange', handleCueMutation )

        // Immediate baseline processing check
        handleCueMutation()

        return () => {
            activeNativeTrack.removeEventListener( 'cuechange', handleCueMutation )
        }
    }, [videoElement, activeTrack] )


    if ( !areCaptionsEnabled )
        return null

    return (
        <div
            ref={captionsRootRef}
            className={classes.captions.root}
            onPointerMove={handleDrag}
            onTouchMove={handleDrag}
            onPointerUp={handleDragEnd}
            onTouchEnd={handleDragEnd}
            onPointerLeave={handleDragEnd}
        >
            <div
                ref={captionsContainerRef}
                className={classes.captions.captionsContainer}
                data-grabbing={isDragging || undefined}
                onDoubleClick={resetCaptionsPosition}
                onTouchStart={handleDragStart}
                onPointerDown={handleDragStart}
                onClick={e => ( e.preventDefault(), e.stopPropagation() )}
            >
                {!isEditingCaptionStyles && activeCues.map( ( cueText, index ) => (
                    <span
                        key={index}
                        className={classes.captions.captionsText}
                        // Enables standard VTT bolding <b>/italics <i> string compilation mapping
                        dangerouslySetInnerHTML={{ __html: cueText }}
                    />
                ) )}

                {isEditingCaptionStyles &&
                    <span
                        className={classes.captions.captionsText}
                        // Enables standard VTT bolding <b>/italics <i> string compilation mapping
                        dangerouslySetInnerHTML={{ __html: "Captions will look like this." }}
                    />}
            </div>
        </div>
    )
}