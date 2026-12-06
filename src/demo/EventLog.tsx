import { useId, useState, useSyncExternalStore } from 'react'
import { EVENT_LOG_LIMIT, type EventLogStore } from './eventLogStore'
import { Button } from './ui/Button'
import { Switch } from './ui/Switch'

// Event name prefix (after any `before:`) → chip colour group; anything unlisted is "other".
const EVENT_GROUPS: Record<string, string> = {
	play: 'media',
	pause: 'media',
	ended: 'media',
	waiting: 'media',
	canplay: 'media',
	loadedmetadata: 'media',
	duration: 'media',
	timeupdate: 'media',
	progress: 'media',
	volume: 'media',
	rate: 'media',
	seek: 'seek',
	chapter: 'chapter',
	timeline: 'timeline',
	shortcut: 'keyboard',
}

const groupOf = ( type: string ) => {
	const name = type.replace( /^before:/, '' )
	const prefix = Object.keys( EVENT_GROUPS ).find( ( key ) => name.startsWith( key ) )
	return prefix ? EVENT_GROUPS[prefix] : 'other'
}

export function EventLog ( { log }: { log: EventLogStore } ) {
	const entries = useSyncExternalStore( log.subscribe, log.getEntries )
	const [filter, setFilter] = useState( '' )
	const [noisy, setNoisy] = useState( false )
	const noisyId = useId()

	const terms = filter.toLowerCase().split( ',' ).map( ( term ) => term.trim() ).filter( Boolean )
	const shown = terms.length === 0 ? entries : entries.filter( ( entry ) => terms.some( ( term ) => entry.type.toLowerCase().includes( term ) ) )

	return (
		<div className="pg-log-view">
			<div className="pg-log-toolbar">
				<input
					type="search"
					aria-label="Filter events"
					placeholder="Filter, e.g. seek, chapter"
					value={filter}
					onChange={( e ) => setFilter( e.target.value )}
				/>
				<span className="pg-log-toolbar__end">
					<span className="pg-log-toolbar__noisy">
						<Switch
							aria-labelledby={noisyId}
							checked={noisy}
							onChange={( checked ) => {
								setNoisy( checked )
								log.setCaptureNoisy( checked )
							}}
						/>
						<span id={noisyId}>
							timeupdate &amp; progress
						</span>
					</span>
					<Button onClick={log.clear}>
						Clear
					</Button>
					<span className="pg-muted" title={`ref.on('*'), newest first, last ${EVENT_LOG_LIMIT}`}>
						{shown.length}/{entries.length}
					</span>
				</span>
			</div>
			<ol className="pg-log" data-testid="event-log">
				{shown.length === 0 && (
					<li className="pg-muted">
						No events.
					</li>
				)}
				{shown.map( ( entry ) => (
					<li key={entry.id}>
						<span className="pg-log__meta">
							{entry.player} {entry.at}s
						</span>
						<span className="pg-chip" data-group={groupOf( entry.type )}>
							{entry.type}
						</span>
						{entry.detail && (
							<span className="pg-log__detail">
								{entry.detail}
							</span>
						)}
					</li>
				) )}
			</ol>
		</div>
	)
}
