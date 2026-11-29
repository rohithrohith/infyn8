import React, { memo } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'
import { DEFAULT_STRINGS as strings } from '../../../video-player/strings'

function TogglePlayButton () {

  const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
  const icons = useVideoPlayerStore( ( state ) => state.icons )

  const { togglePlay } = useVideoPlayerStore( ( state ) => state.actions )

  const label = isPlaying ? strings.pause : strings.play

  return (
    <VideoPlayerButton
      aria-label={label}
      tooltip={label}
      shortcutAction="togglePlay"
      icon={!isPlaying ? icons.play : icons.pause}
      onClick={togglePlay}
    />
  )
}

export default memo( TogglePlayButton )
