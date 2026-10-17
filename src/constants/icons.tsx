import { ArrowLeft, Captions, CaptionsOff, Cast, Check, ChevronRight, CircleGauge, Clock, ClosedCaption, FastForward, Hd, ListVideo, Maximize, Minimize, MoreVertical, Pause, PictureInPicture, PictureInPicture2, Play, Rewind, Settings, SkipBack, SkipForward, Volume, Volume1, Volume2, VolumeOff, X } from 'lucide-react'
import { DEFAULT_VIDEO_PLAYER_CLASSES as c } from './defaults'
import { Icons } from '../types/video-player/defaults.types'

export const ICONS: Icons = {

    // Play & Pause
    play: <Play className={c.icon} />,
    pause: <Pause className={c.icon} />,

    // Volume
    lowVolume: <Volume className={c.icon} />,
    mediumVolume: <Volume1 className={c.icon} />,
    highVolume: <Volume2 className={c.icon} />,
    muted: <VolumeOff className={c.icon} />,

    // Seek & Skip
    skipForward: <SkipForward className={c.icon} />,
    skipBackward: <SkipBack className={c.icon} />,
    seekForward: <FastForward className={c.icon} />,
    seekBackward: <Rewind className={c.icon} />,
    playbackSpeed: <CircleGauge className={c.icon} />,

    // Fullscreen
    enterFullscreen: <Maximize className={c.icon} />,
    exitFullscreen: <Minimize className={c.icon} />,

    // Captions
    closedCaptions: <ClosedCaption className={c.icon} />,
    captions: <Captions className={c.icon} />,
    captionsOff: <CaptionsOff className={c.icon} />,

    cast: <Cast className={c.icon} />,
    settings: <Settings className={c.icon} />,
    arrowBack: <ArrowLeft className={c.icon} />,
    chevronRight: <ChevronRight className={c.icon} />,

    checkIcon: <Check className={c.icon} />,
    quality: <Hd className={c.icon} />,
    pip: <PictureInPicture2 className={c.icon} />,
    close: <X className={c.icon} />,
    more: <MoreVertical className={c.icon} />,
    time: <Clock className={c.icon} />,
    chapters: <ListVideo className={c.icon} />
}