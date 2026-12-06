import { useEffect, useRef } from 'react'
import { VideoPlayer, type VideoPlayerInstance } from '../video-player'
import { toPlayerProps, type PlaygroundConfig } from './config'
import { formatDetail, type EventLogStore } from './eventLogStore'
import { QaCustomControlsBar } from './CustomControls'
import { findPreset } from './sources'
import { StatePanel } from './StatePanel'

interface PlayerSlotProps {
	name: string
	config: PlaygroundConfig
	log: EventLogStore
	stateHost: HTMLElement | null
}

export function PlayerSlot ( { name, config, log, stateHost }: PlayerSlotProps ) {
	const playerRef = useRef<VideoPlayerInstance>( null )
	const preset = findPreset( config.source )
	// timelineData chapters stand in for the VTT ones while a chapter is locked.
	const tracks = preset.tracks?.filter( ( track ) => track.kind !== 'chapters' || !( config.lockedChapter && preset.chapters ) )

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
				{...toPlayerProps( config )}
				panel={<StatePanel host={stateHost} />}
			>
				{tracks?.map( ( track ) => (
					<track
						key={track.src}
						kind={track.kind}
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
