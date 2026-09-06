import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function SeekForwardButton () {

    const { icons, seekStep, controllerOptions, actions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        icons: state.icons,
        seekStep: state.seekStep,
        controllerOptions: state.controllerOptions,
        actions: state.actions,
    } ) ) )

    const shortcut = useKeyBindingLabel( 'seekForward' )

    if ( controllerOptions?.seekPlus10 === false ) return null

    return (
        <VideoPlayerButton
            variant="stretched"
            icon={icons.seekForward}
            onClick={() => actions.seekPlusTen()}
            tooltip={`Forward ${seekStep}s`}
            shortcuts={[[shortcut]]}
        />
    )
}
