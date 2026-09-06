import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function SeekBackwardButton () {

    const { icons, seekStep, controllerOptions, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        seekStep: state.seekStep,
        controllerOptions: state.controllerOptions,
        actions: state.actions,
    } ) ) )

    const shortcut = useKeyBindingLabel( 'seekBackward' )

    if ( controllerOptions?.seekMinus10 === false ) return null

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.seekBackward}
            onClick={() => actions.seekMinusTen()}
            tooltip={`Back ${seekStep}s`}
            shortcuts={[[shortcut]]}
        />
    )
}
