import { Fragment, StrictMode, useEffect, useMemo, useState } from 'react'
import { DEFAULT_CONFIG, loadConfig, saveConfig, type PlaygroundConfig } from './config'
import { DevPanel } from './DevPanel'
import { createEventLog } from './eventLogStore'
import { Inspector } from './Inspector'
import { PlayerSlot } from './PlayerSlot'
import { createSource } from './sources'

import '@infyn8/react/video-player/styles.css'
import './playground.scss'

export interface PlaygroundProps {
	/** The host's colour mode; the playground has no theme setting of its own. */
	colorMode: 'light' | 'dark'
	/** Where the host serves the root public/ folder, e.g. '/' or '/infyn8/'. */
	baseUrl: string
}

// QA playground for manual passes (desktop and phone). Not part of the library build.
export function Playground ( { colorMode, baseUrl }: PlaygroundProps ) {
	const [config, setConfig] = useState( loadConfig )
	const [mountKey, setMountKey] = useState( 0 )
	const [log] = useState( createEventLog )
	const [stateHostA, setStateHostA] = useState<HTMLElement | null>( null )
	const [stateHostB, setStateHostB] = useState<HTMLElement | null>( null )
	const source = useMemo( () => createSource( baseUrl ), [baseUrl] )

	useEffect( () => saveConfig( config ), [config] )

	const update = ( patch: Partial<PlaygroundConfig> ) => setConfig( ( current ) => ( { ...current, ...patch } ) )
	// Toggling StrictMode swaps the wrapper, which remounts the players as well.
	const Mode = config.strictMode ? StrictMode : Fragment

	return (
		<div className="pg" data-pg-theme={colorMode}>
			<main className="pg-stage">
				<div className={config.sideBySide ? 'pg-players pg-players--two' : 'pg-players'}>
					<Mode>
						<PlayerSlot
							key={`a-${mountKey}`}
							name="A"
							config={config}
							source={source}
							log={log}
							stateHost={stateHostA}
						/>
						{config.sideBySide && (
							<PlayerSlot
								key={`b-${mountKey}`}
								name="B"
								config={config}
								source={source}
								log={log}
								stateHost={stateHostB}
							/>
						)}
					</Mode>
				</div>
				<p className="pg-attribution">
					Elephants Dream © 2006 Blender Foundation / Netherlands Media Art Institute ·{' '}
					<a href="https://creativecommons.org/licenses/by/2.5/" target="_blank" rel="noreferrer">
						CC BY 2.5
					</a>
				</p>
			</main>

			<aside className="pg-inspector">
				<Inspector
					config={config}
					mountKey={mountKey}
					onChange={update}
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
			/>
		</div>
	)
}
