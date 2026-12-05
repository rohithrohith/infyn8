import React, { useMemo } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { formatDuration } from '../../../utilities/video-player/helpers'

export interface TimelinePreviewProps {
    /** `'spritesheet'`: tiles cut from one image. `'native'`: a second `<video>` seeked to the hovered time. Default `'native'`. */
    variant?: 'spritesheet' | 'native'
    /** The spritesheet image, or the video for `'native'`. No thumbnail without it. */
    src?: string
    /** Seconds between spritesheet tiles. Default 2. */
    interval?: number
    /** Tiles per spritesheet row. Default 20. */
    columns?: number
    /** Tile rows in the spritesheet. Default 17. */
    rows?: number
    /** Tile and thumbnail width in px. Default 160. */
    thumbWidth?: number
    /** Tile and thumbnail height in px. Default 90. */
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
    const classes = useVideoPlayerStore( ( state ) => state.classes.timeline )

    const { chapter = undefined, time = 0 } = timelinePointerMetadata || {}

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
            <div className={classes.previewText}>
                {formatDuration( time )} {chapter && !chapter.title.match( /General Chapter \d+/ ) && `\u00B7 ${chapter.title}`}
            </div>
        </div>
    )
}

export default TimelinePreviewContainer
