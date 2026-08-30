import React from 'react'
import { mergeCssClasses, mergeVideoPlayerCssClasses } from '../../utilities/mergers'

interface SliderInputProps extends Omit<React.ComponentPropsWithoutRef<'input'>, 'value' | 'onChange'> {
    value: number
    onChange: ( value: number ) => void
    classes?: {
        sliderWrapper?: string
        virtualSliderTrack?: string
        slider?: string
    }
}

const defaultClasses = {
    sliderWrapper: "buf-ren__slider-input-wrapper",
    virtualSliderTrack: "buf-ren__virtual-slider-input-track",
    slider: "buf-ren__slider-input"
}

export default function SliderInput ( {
    value,
    onChange,
    classes = defaultClasses,
    min = 0,
    max = 100,
    ...rest
}: SliderInputProps ) {

    const normalizedClases = mergeCssClasses( classes, defaultClasses )

    const handleChange = ( event: React.ChangeEvent<HTMLInputElement> ) => {
        onChange( Number( event.target.value ) )
    }

    const percentage = Math.ceil( ( ( value - Number( min ) ) / ( Number( max ) - Number( min ) ) ) * 100 )

    return (
        <div className={normalizedClases.sliderWrapper}>
            <div
                className={normalizedClases.virtualSliderTrack}
                style={{ '--slider-level': `${percentage}%` } as React.CSSProperties}
            />

            <input
                type="range"
                value={value}
                onChange={handleChange}
                min={min}
                max={max}
                className={normalizedClases.slider}
                {...rest}
            />
        </div>
    )
}