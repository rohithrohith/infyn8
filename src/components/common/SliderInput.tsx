import React from 'react'
import { DEFAULT_VIDEO_PLAYER_CLASSES } from '../../constants/defaults'
import type { VideoPlayerClasses } from '../../types/video-player/defaults.types'

interface SliderInputProps extends Omit<React.ComponentPropsWithoutRef<'input'>, 'value' | 'onChange'> {
    value: number
    onChange: ( value: number ) => void
    classes?: VideoPlayerClasses['sliderInput']
}

export default function SliderInput ( {
    value,
    onChange,
    classes = DEFAULT_VIDEO_PLAYER_CLASSES.sliderInput,
    min = 0,
    max = 100,
    ...rest
}: SliderInputProps ) {

    const handleChange = ( event: React.ChangeEvent<HTMLInputElement> ) => {
        onChange( Number( event.target.value ) )
    }

    const percentage = Math.ceil( ( ( value - Number( min ) ) / ( Number( max ) - Number( min ) ) ) * 100 )

    return (
        <div className={classes.sliderWrapper}>
            <div
                className={classes.virtualSliderTrack}
                style={{ '--infyn8-internal-slider-level': `${percentage}%` } as React.CSSProperties}
            />

            <input
                type="range"
                value={value}
                onChange={handleChange}
                min={min}
                max={max}
                className={classes.slider}
                {...rest}
            />
        </div>
    )
}