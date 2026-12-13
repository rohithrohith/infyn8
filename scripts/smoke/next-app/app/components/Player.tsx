'use client'

import { useRef } from 'react'
import { VideoPlayer, type VideoPlayerInstance, type VideoPlayerProps } from '@infyn8/react/video-player'

import '@infyn8/react/video-player/styles.css'

export default function Player ( props: VideoPlayerProps ) {
	const player = useRef<VideoPlayerInstance>( null )

	return (
		<>
			<VideoPlayer
				{...props}
				ref={player}
				onEnded={() => player.current?.seekTo( 0 )}
			/>
			<button onClick={() => player.current?.togglePlay()}>Play / pause</button>
		</>
	)
}
