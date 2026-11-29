import { ArrowLeft, Captions, CaptionsOff, Cast, Check, ChevronRight, CircleGauge, Clock, ClosedCaption, FastForward, Hd, ListVideo, Maximize, Minimize, MoreVertical, Pause, PictureInPicture, PictureInPicture2, Play, Rewind, Settings, SkipBack, SkipForward, Volume, Volume1, Volume2, VolumeOff, X } from 'lucide-react'
import { DEFAULT_VIDEO_PLAYER_CLASSES as c } from './defaults'
import { Icons } from '../types/video-player/defaults.types'

export const ICONS: Icons = {

    // Play & Pause
    play: <Play className={c.icon} aria-hidden="true" />,
    pause: <Pause className={c.icon} aria-hidden="true" />,

    // Volume
    lowVolume: <Volume className={c.icon} aria-hidden="true" />,
    mediumVolume: <Volume1 className={c.icon} aria-hidden="true" />,
    highVolume: <Volume2 className={c.icon} aria-hidden="true" />,
    muted: <VolumeOff className={c.icon} aria-hidden="true" />,

    // Seek & Skip
    skipForward: <SkipForward className={c.icon} aria-hidden="true" />,
    skipBackward: <SkipBack className={c.icon} aria-hidden="true" />,
    seekForward: <FastForward className={c.icon} aria-hidden="true" />,
    seekBackward: <Rewind className={c.icon} aria-hidden="true" />,
    playbackSpeed: <CircleGauge className={c.icon} aria-hidden="true" />,

    // Fullscreen
    enterFullscreen: <Maximize className={c.icon} aria-hidden="true" />,
    exitFullscreen: <Minimize className={c.icon} aria-hidden="true" />,

    // Captions
    closedCaptions: <ClosedCaption className={c.icon} aria-hidden="true" />,
    captions: <Captions className={c.icon} aria-hidden="true" />,
    captionsOff: <CaptionsOff className={c.icon} aria-hidden="true" />,

    cast: <Cast className={c.icon} aria-hidden="true" />,
    settings: <Settings className={c.icon} aria-hidden="true" />,
    arrowBack: <ArrowLeft className={c.icon} aria-hidden="true" />,
    chevronRight: <ChevronRight className={c.icon} aria-hidden="true" />,

    checkIcon: <Check className={c.icon} aria-hidden="true" />,
    quality: <Hd className={c.icon} aria-hidden="true" />,
    pip: <PictureInPicture2 className={c.icon} aria-hidden="true" />,
    close: <X className={c.icon} aria-hidden="true" />,
    more: <MoreVertical className={c.icon} aria-hidden="true" />,
    time: <Clock className={c.icon} aria-hidden="true" />,
    chapters: <ListVideo className={c.icon} aria-hidden="true" />
}