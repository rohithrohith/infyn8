import React, { memo } from 'react'
import { useVideoPlayerStore, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'

function PlayButton () {

  const icons = useVideoPlayerIcons()
  const strings = useVideoPlayerStrings()
  const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
  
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

export default memo( PlayButton )
