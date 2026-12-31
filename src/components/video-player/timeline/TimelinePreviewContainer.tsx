import React, { useMemo, type CSSProperties } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import type { SpritesheetOptions } from '../../../utils/thumbnails'
import { formatTime } from '../../../utils/time'

export type TimelinePreviewProps = SpritesheetOptions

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

    return (
        <div
            className={classes.preview}
            style={{
                '--infyn8-internal-preview-width': `${thumbWidth}px`,
                '--infyn8-internal-preview-height': `${thumbHeight}px`,
            } as CSSProperties}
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
                {formatTime( time, { pad: true } )} {chapter && !chapter.title.match( /General Chapter \d+/ ) && `\u00B7 ${chapter.title}`}
            </div>
        </div>
    )
}

export default TimelinePreviewContainer
