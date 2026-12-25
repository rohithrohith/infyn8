import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { VideoPlayer, type VideoPlayerInstance } from '@infyn8/react/video-player'
import { toPlayerProps, type PlaygroundConfig } from './config'
import { formatDetail, type EventLogStore } from './eventLogStore'
import { QaCustomControlsBar } from './CustomControls'
import type { PlaygroundSource } from './sources'
import { sourceTracks } from './sourceTracks'
import { StatePanel } from './StatePanel'

interface PlayerSlotProps {
	name: string
	config: PlaygroundConfig
	source: PlaygroundSource
	log: EventLogStore
	stateHost: HTMLElement | null
}

export function PlayerSlot ( { name, config, source, log, stateHost }: PlayerSlotProps ) {
	const playerRef = useRef<VideoPlayerInstance>( null )

	useEffect( () => playerRef.current?.on( '*', ( e ) => log.push( {
		player: name,
		type: e.type,
		at: ( e.player.video?.currentTime ?? 0 ).toFixed( 2 ),
		detail: formatDetail( e.detail ),
	} ) ), [log, name] )

	// The media's own shape, so the stage fits the player at any aspect ratio; 16:9 until it's known.
	const [ratio, setRatio] = useState<number | null>( null )

	useEffect( () => playerRef.current?.on( 'loadedmetadata', ( e ) => {
		const video = e.player.video
		if ( video?.videoWidth && video.videoHeight ) setRatio( video.videoWidth / video.videoHeight )
	} ), [] )

	return (
		<div className="pg-player" style={ratio ? { '--pg-ratio': ratio } as CSSProperties : undefined}>
			{config.sideBySide && (
				<div className="pg-player__label">
					Player {name}
				</div>
			)}
			<VideoPlayer
				ref={playerRef}
				{...toPlayerProps( config, source )}
				panel={<StatePanel host={stateHost} />}
			>
				{sourceTracks( source, !config.lockedChapter )}
				{!config.controls && <QaCustomControlsBar />}
			</VideoPlayer>
		</div>
	)
}
