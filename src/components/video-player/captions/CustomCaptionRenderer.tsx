// components/video-player/CustomCaptionRenderer.tsx
import React, { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { getClientX, getClientY } from '../../../utilities/video-player/helpers'
import { sanitizeCueHtml } from '../../../utils/cues'

type DragEvent = React.PointerEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>

const EMPTY_CUES_JSON = '[]'

// The active cues' texts as one JSON string: a snapshot that compares by value, so a re-render
// without a cue change keeps the same snapshot. Active cues are read here, not kept in the store.
const activeCueTextsJson = ( track: TextTrack | undefined ) => track?.activeCues
    ? JSON.stringify( Array.from( track.activeCues, ( cue ) => ( cue as VTTCue ).text ) )
    : EMPTY_CUES_JSON

export default function CustomCaptionRenderer () {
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

    // The selected subtitles or captions track, matched by the token setActiveTrack stores
    const activeNativeTrack = videoElement && activeTrack !== null
        ? Array.from( videoElement.textTracks ).find( ( t ) => t.id === activeTrack || t.label === activeTrack || t.language === activeTrack )
        : undefined

    const subscribeToCues = useCallback( ( onCueChange: () => void ) => {
        if ( !activeNativeTrack ) return () => {}
        activeNativeTrack.addEventListener( 'cuechange', onCueChange )
        return () => activeNativeTrack.removeEventListener( 'cuechange', onCueChange )
    }, [activeNativeTrack] )

    const activeCuesJson = useSyncExternalStore( subscribeToCues, () => activeCueTextsJson( activeNativeTrack ), () => EMPTY_CUES_JSON )

    // Sanitized to the WebVTT-safe tag allowlist before this ever reaches dangerouslySetInnerHTML
    const activeCues = useMemo( () => ( JSON.parse( activeCuesJson ) as string[] ).map( sanitizeCueHtml ), [activeCuesJson] )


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