import { Fragment, StrictMode, useEffect, useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { DEFAULT_CONFIG, loadConfig, saveConfig, type PlaygroundConfig } from './demo/config'
import { ControlPanel } from './demo/ControlPanel'
import { EventLog } from './demo/EventLog'
import { createEventLog } from './demo/eventLogStore'
import { PlayerSlot } from './demo/PlayerSlot'
import { findPreset } from './demo/sources'
import { NEXT_THEME, useResolvedTheme } from './demo/theme'

import './demo/playground.scss'

const DOCS_URL = import.meta.env.DEV ? 'http://localhost:3000/infyn8/' : 'https://rohithrohith.github.io/infyn8/'
const GITHUB_URL = 'https://github.com/rohithrohith/infyn8'

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon }

// QA playground for manual passes (desktop and phone, via `npm run dev`). Not part of the library build.
function App () {
	const [config, setConfig] = useState( loadConfig )
	const [mountKey, setMountKey] = useState( 0 )
	const [log] = useState( createEventLog )
	const [stateHostA, setStateHostA] = useState<HTMLElement | null>( null )
	const [stateHostB, setStateHostB] = useState<HTMLElement | null>( null )
	const resolvedTheme = useResolvedTheme( config.theme )

	useEffect( () => saveConfig( config ), [config] )

	const update = ( patch: Partial<PlaygroundConfig> ) => setConfig( ( current ) => ( { ...current, ...patch } ) )
	// Toggling StrictMode swaps the wrapper, which remounts the players as well.
	const Mode = config.strictMode ? StrictMode : Fragment
	const preset = findPreset( config.source )
	const ThemeIcon = THEME_ICONS[config.theme]

	return (
		<div className="pg" data-pg-theme={resolvedTheme}>
			<header className="pg-topbar">
				<a className="pg-brand" href="/">
					<picture>
						<source media="(max-width: 600px)" srcSet={`/brand/${resolvedTheme}-logo.svg`} />
						<img src={`/brand/${resolvedTheme}-text-logo.svg`} alt="infyn8" />
					</picture>
				</a>
				<span className="pg-topbar__title">
					Playground
				</span>
				<span className="pg-badge">
					mount #{mountKey}
				</span>
				<span className="pg-badge">
					{config.strictMode ? 'StrictMode' : 'no StrictMode'}
				</span>
				<nav className="pg-topbar__links">
					<a href="/plain.html">
						Plain player
					</a>
					<a href={DOCS_URL}>
						Docs
					</a>
					<a href={GITHUB_URL}>
						GitHub
					</a>
				</nav>
				<button
					type="button"
					className="pg-icon-button"
					aria-label={`Theme: ${config.theme}`}
					title={`Theme: ${config.theme}`}
					onClick={() => update( { theme: NEXT_THEME[config.theme] } )}
				>
					<ThemeIcon size={18} aria-hidden />
				</button>
			</header>

			<main className="pg-stage">
				<div className="pg-stage__caption">
					<strong>
						{preset.label}
					</strong>
					{preset.note && <span className="pg-muted"> · {preset.note}</span>}
				</div>
				<div className={config.sideBySide ? 'pg-players pg-players--two' : 'pg-players'}>
					<Mode>
						<PlayerSlot
							key={`a-${mountKey}`}
							name="A"
							config={config}
							log={log}
							stateHost={stateHostA}
						/>
						{config.sideBySide && (
							<PlayerSlot
								key={`b-${mountKey}`}
								name="B"
								config={config}
								log={log}
								stateHost={stateHostB}
							/>
						)}
					</Mode>
				</div>
			</main>

			<aside className="pg-inspector">
				<ControlPanel
					config={config}
					onChange={update}
					onRemount={() => setMountKey( ( key ) => key + 1 )}
					onReset={() => setConfig( ( current ) => ( { ...DEFAULT_CONFIG, theme: current.theme } ) )}
				/>
			</aside>

			<section className="pg-devpanel">
				<EventLog log={log} />
				<section className="pg-card">
					<h2>
						State <small>useVideoPlayerState</small>
					</h2>
					<div className={config.sideBySide ? 'pg-states pg-states--two' : 'pg-states'}>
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
			</section>
		</div>
	)
}

export default App
