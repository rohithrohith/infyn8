import { useEffect, useRef } from 'react'
import { VideoPlayer, type VideoPlayerInstance } from '@infyn8/react/video-player'
import { toPlayerProps, type PlaygroundConfig } from './config'
import { formatDetail, type EventLogStore } from './eventLogStore'
import { QaCustomControlsBar } from './CustomControls'
import type { PlaygroundSource } from './sources'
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

	return (
		<div className="pg-player">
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
				{source.tracks.map( ( track ) => (
					<track
						key={track.src}
						kind="subtitles"
						src={track.src}
						srcLang={track.srcLang}
						label={track.label}
						default={track.default}
					/>
				) )}
				{!config.controls && <QaCustomControlsBar />}
			</VideoPlayer>
		</div>
	)
}
