export interface EventLogEntry {
	id: number
	player: string
	type: string
	at: string
	detail: string
}

export const EVENT_LOG_LIMIT = 300
// Fire several times a second, so they stay out unless asked for.
const NOISY_EVENTS = new Set( ['timeupdate', 'progress'] )

/**
 * Lives outside React state, so a burst of events re-renders only the log, never the players.
 */
export function createEventLog () {
	let entries: EventLogEntry[] = []
	let nextId = 0
	let captureNoisy = false
	const listeners = new Set<() => void>()
	const notify = () => listeners.forEach( ( listener ) => listener() )

	return {
		push ( entry: Omit<EventLogEntry, 'id'> ) {
			if ( NOISY_EVENTS.has( entry.type ) && !captureNoisy ) return
			entries = [{ ...entry, id: nextId++ }, ...entries].slice( 0, EVENT_LOG_LIMIT )
			notify()
		},
		clear () {
			entries = []
			notify()
		},
		setCaptureNoisy ( value: boolean ) {
			captureNoisy = value
		},
		subscribe ( listener: () => void ) {
			listeners.add( listener )
			return () => listeners.delete( listener )
		},
		getEntries: () => entries,
	}
}

export type EventLogStore = ReturnType<typeof createEventLog>

// One line of JSON with numbers rounded; tolerates circular or unserializable payloads.
export function formatDetail ( detail: unknown ): string {
	if ( detail === undefined ) return ''

	const seen = new WeakSet<object>()
	try {
		const text = JSON.stringify( detail, ( _key, value: unknown ) => {
			if ( typeof value === 'number' ) return Math.round( value * 100 ) / 100
			if ( typeof value === 'object' && value !== null ) {
				if ( seen.has( value ) ) return '[circular]'
				seen.add( value )
			}
			return value
		} )
		return text.length > 160 ? `${text.slice( 0, 160 )}…` : text
	} catch {
		return '[unserializable]'
	}
}
