import { Fragment, StrictMode, useEffect, useState } from 'react'
import { DEFAULT_CONFIG, loadConfig, saveConfig, type PlaygroundConfig } from './demo/config'
import { ControlPanel } from './demo/ControlPanel'
import { EventLog } from './demo/EventLog'
import { createEventLog } from './demo/eventLogStore'
import { PlayerSlot } from './demo/PlayerSlot'

import './demo/playground.scss'

// QA playground for manual passes (desktop and phone, via `npm run dev`). Not part of the library build.
function App () {
	const [config, setConfig] = useState( loadConfig )
	const [mountKey, setMountKey] = useState( 0 )
	const [log] = useState( createEventLog )
	const [stateHostA, setStateHostA] = useState<HTMLElement | null>( null )
	const [stateHostB, setStateHostB] = useState<HTMLElement | null>( null )

	useEffect( () => saveConfig( config ), [config] )

	const update = ( patch: Partial<PlaygroundConfig> ) => setConfig( ( current ) => ( { ...current, ...patch } ) )
	// Toggling StrictMode swaps the wrapper, which remounts the players as well.
	const Mode = config.strictMode ? StrictMode : Fragment

	return (
		<div className="qa">
			<header className="qa-header">
				<h1>infyn8 QA playground</h1>
				<span className="qa-muted">mount #{mountKey} · {config.strictMode ? 'StrictMode' : 'no StrictMode'}</span>
				<a href="/plain.html">Plain player</a>
			</header>

			<div className="qa-layout">
				<div className="qa-main">
					<div className={config.sideBySide ? 'qa-players qa-players--two' : 'qa-players'}>
						<Mode>
							<PlayerSlot
key={`a-${mountKey}`}
name="A"
config={config}
log={log}
stateHost={stateHostA} />
							{config.sideBySide && <PlayerSlot
key={`b-${mountKey}`}
name="B"
config={config}
log={log}
stateHost={stateHostB} />}
						</Mode>
					</div>
					<EventLog log={log} />
				</div>

				<aside className="qa-side">
					<ControlPanel
						config={config}
						onChange={update}
						onRemount={() => setMountKey( ( key ) => key + 1 )}
						onReset={() => setConfig( DEFAULT_CONFIG )}
					/>
					<section className="qa-card">
						<h2>State <small>useVideoPlayerState</small></h2>
						<div className={config.sideBySide ? 'qa-states qa-states--two' : 'qa-states'}>
							<div>
								{config.sideBySide && <h3>A</h3>}
								<div ref={setStateHostA} />
							</div>
							{config.sideBySide && (
								<div>
									<h3>B</h3>
									<div ref={setStateHostB} />
								</div>
							)}
						</div>
					</section>
				</aside>
			</div>
		</div>
	)
}

export default App
