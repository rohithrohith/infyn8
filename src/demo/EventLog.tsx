import { useState, useSyncExternalStore } from 'react'
import { EVENT_LOG_LIMIT, type EventLogStore } from './eventLogStore'

export function EventLog ( { log }: { log: EventLogStore } ) {
	const entries = useSyncExternalStore( log.subscribe, log.getEntries )
	const [filter, setFilter] = useState( '' )
	const [noisy, setNoisy] = useState( false )

	const terms = filter.toLowerCase().split( ',' ).map( ( term ) => term.trim() ).filter( Boolean )
	const shown = terms.length === 0 ? entries : entries.filter( ( entry ) => terms.some( ( term ) => entry.type.toLowerCase().includes( term ) ) )

	return (
		<section className="qa-card">
			<h2>Event log <small>ref.on('*'), newest first, last {EVENT_LOG_LIMIT}</small></h2>
			<div className="qa-row">
				<input
					type="search"
					placeholder="Filter by name, e.g. seek, chapter"
					value={filter}
					onChange={( e ) => setFilter( e.target.value )}
				/>
				<label>
					<input
						type="checkbox"
						checked={noisy}
						onChange={( e ) => {
							setNoisy( e.target.checked )
							log.setCaptureNoisy( e.target.checked )
						}}
					/>
					timeupdate &amp; progress
				</label>
				<button type="button" onClick={log.clear}>Clear</button>
				<span className="qa-muted">{shown.length}/{entries.length}</span>
			</div>
			<ol className="qa-log" data-testid="event-log">
				{shown.length === 0 && <li className="qa-muted">No events.</li>}
				{shown.map( ( entry ) => (
					<li key={entry.id}>
						<span className="qa-muted">{entry.player} {entry.at}s</span>
						{' '}
						<strong>{entry.type}</strong>
						{entry.detail && <span> {entry.detail}</span>}
					</li>
				) )}
			</ol>
		</section>
	)
}
