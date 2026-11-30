import React from 'react'
import { useAriaKeyShortcuts, useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import SliderInput from '../../common/SliderInput'
import { formatPlayerString } from '../../../video-player/strings'

export default function VolumeControl () {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const { volume, isMuted, classes, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        volume: state.volume,
        isMuted: state.isMuted,
        classes: state.classes,
        actions: state.actions,
    } ) ) )

    const muteShortcuts = useAriaKeyShortcuts( 'toggleMute' )

    const isSilent = isMuted || volume === 0
    // `volume` keeps the real level while muted; the slider shows what is heard.
    const volumePercent = isMuted ? 0 : Math.round( volume * 100 )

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

            <button onClick={handleToggleMute} className={mergedButtonClassName} aria-label={isSilent ? strings.unmute : strings.mute} aria-keyshortcuts={muteShortcuts}>
                {isSilent ? icons.muted : volume < 0.75 ? icons.mediumVolume : icons.highVolume}
            </button>

            <div className={classes.volumeController.sliderInputContainer}>
                <SliderInput
                    classes={classes.sliderInput}
                    value={volumePercent}
                    min={0}
                    max={100}
                    onChange={handleVolumeUpdate}
                    aria-label={strings.volume}
                    aria-valuetext={formatPlayerString( strings, 'volumeValue', { percent: volumePercent } )}
                />
            </div>

        </div>
    )
}
