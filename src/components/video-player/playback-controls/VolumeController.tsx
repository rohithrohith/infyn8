import React from 'react'
import { ICONS } from '../../../constants/icons'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import SliderInput from '../../common/SliderInput'

export default function VolumeController () {

    const { volume, classes, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        volume: state.volume,
        classes: state.classes,
        actions: state.actions,
    } ) ) )

    const { setVolume, toggleMute } = actions

    const mergedContainerClassName = [classes.volumeController.root].join( " " )
    const mergedButtonClassName = [classes.buttons.iconButton, classes.buttons.stretchedIconButton].join( " " )

    const handleVolumeUpdate = ( value: number ) => {
        setVolume( +value / 100 )
    }

    const handleToggleMute = () => {
        toggleMute()
    }

    return (
        <div className={mergedContainerClassName}>

            <button onClick={handleToggleMute} className={mergedButtonClassName} >
                {volume === 0 ? ICONS.muted : volume < 0.75 ? ICONS.mediumVolume : ICONS.highVolume}
            </button>

            <div className={classes.volumeController.sliderInputContainer}>
                <SliderInput value={volume * 100} min={0} max={100} onChange={handleVolumeUpdate} />
            </div>

        </div>
    )
}
