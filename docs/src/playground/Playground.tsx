import { Fragment, StrictMode, useEffect, useRef, useState } from 'react'
import type { VideoPlayerInstance } from '@infyn8/react/video-player'
import { DEFAULT_CONFIG, loadConfig, saveConfig, type PlaygroundConfig } from './config'
import { Credits } from './Credits'
import { DevPanel } from './DevPanel'
import { createEventLog } from './eventLogStore'
import { Inspector } from './Inspector'
import { MediaTools, type GeneratedMedia } from './MediaTools'
import { PlayerSlot } from './PlayerSlot'
import { createCustomSource, findSource, sourceCredits, type PlaygroundSource } from './sources'

import '@infyn8/react/video-player/styles.css'
import './playground.scss'

export interface PlaygroundProps {
	/** The host's colour mode; the playground has no theme setting of its own. */
	colorMode: 'light' | 'dark'
}

const CREDITS = sourceCredits()

// QA playground for manual passes (desktop and phone). Not part of the library build.
export function Playground ( { colorMode }: PlaygroundProps ) {
	const [config, setConfig] = useState( loadConfig )
	const [mountKey, setMountKey] = useState( 0 )
	const [log] = useState( createEventLog )
	const [stateHostA, setStateHostA] = useState<HTMLElement | null>( null )
	const [stateHostB, setStateHostB] = useState<HTMLElement | null>( null )
	const [custom, setCustom] = useState<PlaygroundSource | null>( null )
	const [generated, setGenerated] = useState<GeneratedMedia | null>( null )
	const playerA = useRef<VideoPlayerInstance>( null )
	const picked = config.source === 'custom' ? custom : findSource( config.source ) ?? null
	// A poster or spritesheet made in the Media tools tab replaces the source's own, for that source only.
	const source = picked && generated?.src === picked.src
		? { ...picked, poster: generated.poster ?? picked.poster, preview: generated.preview ?? picked.preview }
		: picked

	useEffect( () => saveConfig( config ), [config] )

	const update = ( patch: Partial<PlaygroundConfig> ) => setConfig( ( current ) => ( { ...current, ...patch } ) )
	// A replaced file's object URL is freed here; the last one lives until the page unloads.
	const replaceCustom = ( next: PlaygroundSource ) => {
		if ( custom?.src.startsWith( 'blob:' ) ) URL.revokeObjectURL( custom.src )
		setCustom( next )
	}
	// Toggling StrictMode swaps the wrapper, which remounts the players as well.
	const Mode = config.strictMode ? StrictMode : Fragment
	// A new source remounts the players too, so no tracks or chapters carry over from the last one.
	const slotKey = `${mountKey}-${source?.src}`

	return (
		<div className="pg" data-pg-theme={colorMode}>
			<main className="pg-stage">
				{source ? (
					<div className={config.sideBySide ? 'pg-players pg-players--two' : 'pg-players'}>
						<Mode>
							<PlayerSlot
								key={`a-${slotKey}`}
								name="A"
								config={config}
								source={source}
								log={log}
								stateHost={stateHostA}
								playerRef={playerA}
							/>
							{config.sideBySide && (
								<PlayerSlot
									key={`b-${slotKey}`}
									name="B"
									config={config}
									source={source}
									log={log}
									stateHost={stateHostB}
								/>
							)}
						</Mode>
					</div>
				) : (
					<p className="pg-stage__empty">
						Choose a file or paste a URL under Source.
					</p>
				)}
				<Credits credits={CREDITS} className="pg-attribution" />
			</main>

			<aside className="pg-inspector">
				<Inspector
					config={config}
					mountKey={mountKey}
					customLabel={custom?.label ?? null}
					onChange={update}
					onCustomFile={( file ) => replaceCustom( createCustomSource( URL.createObjectURL( file ), file.name, false ) )}
					onCustomUrl={( url, hls ) => replaceCustom( createCustomSource( url, url, hls ) )}
					onRemount={() => setMountKey( ( key ) => key + 1 )}
					onReset={() => setConfig( ( current ) => ( { ...DEFAULT_CONFIG, openGroups: current.openGroups, devTab: current.devTab } ) )}
				/>
			</aside>

			<DevPanel
				tab={config.devTab}
				onTabChange={( devTab ) => update( { devTab } )}
				log={log}
				twoPlayers={config.sideBySide}
				onStateHostA={setStateHostA}
				onStateHostB={setStateHostB}
				mediaTools={picked ? (
					<MediaTools
						key={picked.src}
						source={picked}
						active={config.devTab === 'media'}
						getTime={() => playerA.current?.video?.currentTime ?? 0}
						onGenerated={setGenerated}
					/>
				) : (
					<p className="pg-muted">
						The tools run on the playing source; there is none yet.
					</p>
				)}
			/>
		</div>
	)
}
