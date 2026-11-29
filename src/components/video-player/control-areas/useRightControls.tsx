import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import FullscreenToggler from '../playback-controls/FullscreenToggler'
import PlaybackRateController from '../playback-controls/PlaybackRateController'
import CaptionsToggler from '../playback-controls/CaptionsToggler'
import Settings from '../playback-controls/Settings'
import CastToggle from '../playback-controls/CastToggle'
import PiPToggle from '../playback-controls/PipToggle'
import { useIsNarrowPlayer } from '../../../core/useIsNarrowPlayer'
import { splitRightControls } from '../../../utilities/video-player/helpers'
import type { ControlDescriptor, RightControlId } from '../../../types/video-player/components.types'

/** The built-in right-group controls, split into the bottom bar and the top-right row, plus the narrow flag that drove the split. */
export function useRightControls () {
    const { areCaptionsAvailable, castEnabled, controlPositions } = useVideoPlayerStore( useShallow( ( state ) => ( {
        areCaptionsAvailable: state.areCaptionsAvailable,
        castEnabled: state.castEnabled,
        controlPositions: state.controlPositions,
    } ) ) )
    const isNarrow = useIsNarrowPlayer()

    // Items are bare (no per-item wrapper) - each row shares one pill wrapper.
    const items = useMemo<ControlDescriptor<RightControlId>[]>( () => {
        const list: ControlDescriptor<RightControlId>[] = []
        if ( areCaptionsAvailable )
            list.push( { id: 'captions', render: () => <CaptionsToggler /> } )
        list.push(
            { id: 'pip', render: () => <PiPToggle /> },
            { id: 'playbackRate', render: () => <PlaybackRateController /> },
        )
        if ( castEnabled )
            list.push( { id: 'cast', render: () => <CastToggle /> } )
        list.push(
            { id: 'settings', render: () => <Settings /> },
            { id: 'fullscreen', render: () => <FullscreenToggler /> },
        )
        return list
    }, [areCaptionsAvailable, castEnabled] )

    return useMemo( () => ( { ...splitRightControls( items, controlPositions, isNarrow ), isNarrow } ), [items, controlPositions, isNarrow] )
}
