import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { configureLogger } from '@infyn8/react'
import { VideoPlayer, type VideoPlayerEvent, type VideoPlayerInstance } from '@infyn8/react/video-player'

import '@infyn8/react/video-player/styles.css'

configureLogger( { level: 'warn' } )

function App () {
	const player = useRef<VideoPlayerInstance>( null )
	const [time, setTime] = useState( 0 )

	const onTimeUpdate = ( e: VideoPlayerEvent<'timeupdate'> ) => setTime( e.detail.time )

	return (
		<main>
			<VideoPlayer
				ref={player}
				src="https://example.com/video.mp4"
				onTimeUpdate={onTimeUpdate}
			/>
			<p>{time.toFixed( 1 )}s</p>
			<button onClick={() => player.current?.seekTo( 30 )}>Jump to 0:30</button>

			<VideoPlayer src="https://example.com/stream.m3u8" />
		</main>
	)
}

createRoot( document.getElementById( 'root' )! ).render(
	<StrictMode>
		<App />
	</StrictMode>,
)
