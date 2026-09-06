import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import FullscreenToggler from '../playback-controls/FullscreenToggler'
import PlaybackRateController from '../playback-controls/PlaybackRateController'
import TogglePlayButton from '../playback-controls/TogglePlayButton'
import VolumeController from '../playback-controls/VolumeController'
import CaptionsToggler from '../playback-controls/CaptionsToggler'
import Settings from '../playback-controls/Settings'
import VideoTimeDisplay from '../playback-controls/VideoTimeDisplay'
import CastToggle from '../playback-controls/CastToggle'
import ChaptersButton from '../playback-controls/ChaptersButton'
import PiPToggle from '../playback-controls/PipToggle'
import SeekBackwardButton from '../playback-controls/SeekBackwardButton'
import SeekForwardButton from '../playback-controls/SeekForwardButton'

const ControlBar = () => {
    const { classes, areCaptionsAvailable } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        areCaptionsAvailable: state.areCaptionsAvailable,
    } ) ) )

    // const layout = useVideoPlayerStore((state)=>state.layout)

    return (
        <div className={classes.controlBar}>
            <div className={classes.controlsLeft}>
                <div className={classes.controlBtnsGroup}>
                    <TogglePlayButton />
                </div>
                <div className={classes.controlBtnsGroup}>
                    <SeekBackwardButton />
                    <SeekForwardButton />
                </div>
                <div className={classes.controlBtnsGroup}>
                    <VolumeController />
                </div>
                <div className={classes.controlBtnsGroup}>
                    <VideoTimeDisplay />
                </div>
                <ChaptersButton />
            </div>
            <div className={classes.controlsRight}>
                <div className={classes.controlBtnsGroup}>
                    {areCaptionsAvailable && <CaptionsToggler />}
                    <PiPToggle />
                    <PlaybackRateController />
                    <CastToggle />
                    <Settings />
                    <FullscreenToggler />
                </div>
            </div>
        </div >
    )
}

export default ControlBar