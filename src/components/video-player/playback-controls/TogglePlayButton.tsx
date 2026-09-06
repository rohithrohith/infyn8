import React, { memo, useEffect } from 'react'
import { useKeyBindingLabel, useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'

function TogglePlayButton () {

  const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
  const icons = useVideoPlayerStore( ( state ) => state.icons )

  const classes = useVideoPlayerStore( ( state ) => state.classes )
  const { togglePlay } = useVideoPlayerStore( ( state ) => state.actions )

  const shortcut = useKeyBindingLabel( 'togglePlay' )

  return (
    // <button onClick={togglePlay} className={classes.buttons.stretchedIconButton}>
    //   {!isPlaying ? icons.play : icons.pause}
    // </button>
    <VideoPlayerButton
      tooltip='Toggle play'
      shortcuts={[[shortcut]]}
      icon={!isPlaying ? icons.play : icons.pause}
      onClick={togglePlay}
    />
  )
}

export default memo( TogglePlayButton )
