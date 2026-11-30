import React, { useMemo } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { formatDuration } from '../../../utilities/video-player/helpers'

export interface TimelinePreviewProps {
    variant?: 'spritesheet' | 'native'
    src?: string
    interval?: number
    columns?: number
    rows?: number
    thumbWidth?: number
    thumbHeight?: number
}

const TimelinePreviewContainer: React.FC<TimelinePreviewProps> = ( {
    variant = 'native',
    src,
    interval = 2,
    columns = 20,
    rows = 17,
    thumbWidth = 160,
    thumbHeight = 90,
} ) => {

    const timelinePointerMetadata = useVideoPlayerStore( ( state ) => state.timelinePointerMetadata )
    const duration = useVideoPlayerStore( ( state ) => state.duration ) || 1
    const classes = useVideoPlayerStore( ( state ) => state.classes.timeline )

    // Grab state values safely
    const time = timelinePointerMetadata?.time ?? 0
    // const isVisible = timelinePointerMetadata?.isHovering || timelinePointerMetadata?.isSeeking

    // Compute active ratio for positioning (0.0 to 1.0)
    const ratio = Math.max( 0, Math.min( time / duration, 1 ) )

    // Calculate sprite offset coordinates based on hover timestamp
    const { backgroundPositionX, backgroundPositionY } = useMemo( () => {
        if ( variant !== 'spritesheet' ) return { backgroundPositionX: '0px', backgroundPositionY: '0px' }

        const frameIndex = Math.floor( time / interval )
        const col = frameIndex % columns
        const row = Math.floor( frameIndex / columns )

        return {
            backgroundPositionX: `-${col * thumbWidth}px`,
            backgroundPositionY: `-${row * thumbHeight}px`,
        }
    }, [time, interval, columns, thumbWidth, thumbHeight, variant] )

    // if ( !isVisible ) return null;

    return (
        <div
            className={classes.preview}
            style={{
                ['--infyn8-internal-preview-width' as any]: `${thumbWidth}px`,
                ['--infyn8-internal-preview-height' as any]: `${thumbHeight}px`,
            }}
        >
            {/* No thumbnail without a source: an empty src makes browsers re-request the page. */}
            {src && <div className={classes.previewCard}>
                {variant === 'spritesheet' ? (
                    <div
                        className={classes.previewSprite}
                        style={{
                            backgroundImage: `url("${src}")`,
                            backgroundPosition: `${backgroundPositionX} ${backgroundPositionY}`,
                            backgroundSize: `${columns * thumbWidth}px ${rows * thumbHeight}px`,
                        }}
                    />
                ) : (
                    <video
                        src={src}
                        muted
                        playsInline
                        ref={( ref ) => {
                            if ( ref ) ref.currentTime = time
                        }}
                        className={classes.previewVideo}
                    />
                )}
            </div>}
            <div className={classes.previewTime}>
                {formatDuration( time )}
            </div>
        </div>
    )
}

export default TimelinePreviewContainer
