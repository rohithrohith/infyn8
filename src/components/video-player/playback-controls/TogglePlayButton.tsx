import React, { memo, useEffect } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import VideoPlayerButton from '../VideoPlayerButton'

function TogglePlayButton () {

  const isPlaying = useVideoPlayerStore( ( state ) => state.isPlaying )
  const icons = useVideoPlayerStore( ( state ) => state.icons )

  const classes = useVideoPlayerStore( ( state ) => state.classes )
  const { togglePlay } = useVideoPlayerStore( ( state ) => state.actions )


  return (
    // <button onClick={togglePlay} className={classes.buttons.stretchedIconButton}>
    //   {!isPlaying ? icons.play : icons.pause}
    // </button>
    <VideoPlayerButton
      tooltip='Toggle play'
      shortcuts={[["K"], ["Spacebar"]]}
      icon={!isPlaying ? icons.play : icons.pause}
      onClick={togglePlay}
    />
  )
}

export default memo( TogglePlayButton )
