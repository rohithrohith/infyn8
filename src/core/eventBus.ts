export type EventCallback = ( ...args: unknown[] ) => void

export interface EventBus<TKey extends string = string> {
	on: ( key: TKey, callback: EventCallback ) => void
	off: ( key: TKey, callback: EventCallback ) => void
	emit: ( key: TKey, ...args: unknown[] ) => void
}

export function createEventBus<TKey extends string = string> (): EventBus<TKey> {
	const listeners = new Map<TKey, Set<EventCallback>>()

	return {
		on ( key, callback ) {
			if ( !listeners.has( key ) ) {
				listeners.set( key, new Set() )
			}
			listeners.get( key )!.add( callback )
		},
		off ( key, callback ) {
			listeners.get( key )?.delete( callback )
		},
		emit ( key, ...args ) {
			listeners.get( key )?.forEach( callback => callback( ...args ) )
		},
	}
}
