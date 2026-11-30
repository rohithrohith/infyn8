import type { Logger } from '../logger'
import type { EventDetailArgs, EventHandler, PlayerEvent } from './types'

/** An event whose name is not declared in the event map; its `detail` is `unknown`. */
export type CustomPlayerEvent<TPlayer> = PlayerEvent<Record<string, unknown>, string, TPlayer>

/** Any event an emitter can fire: a declared one or a custom one. */
export type AnyPlayerEvent<TMap, TPlayer> =
	| { [K in keyof TMap & string]: PlayerEvent<TMap, K, TPlayer> }[keyof TMap & string]
	| CustomPlayerEvent<TPlayer>

/** Receives every event, after that event's specific listeners. */
export type WildcardHandler<TMap, TPlayer> = ( e: AnyPlayerEvent<TMap, TPlayer> ) => void

/** Accepts any event name except those declared in `TMap` and `'*'`, so declared events keep their typed overload. */
export type CustomEventName<TMap, T extends string> = T extends keyof TMap | '*' ? never : T

export interface ListenerOptions {
	/** Removes the listener when aborted. */
	signal?: AbortSignal
}

/** Removes the listener it was returned for. Calling it more than once is a no-op. */
export type Dispose = () => void

export interface EmitterOptions<TPlayer> {
	/** Called on every `fire` to fill in `PlayerEvent.player`. */
	getPlayer: () => TPlayer
	logger: Logger
}

/**
 * A typed, framework-free event emitter. Names not declared in `TMap` are allowed and carry `unknown` detail.
 * @internal Not exported; it appears in the declarations only through `VideoPlayerInstance`'s `on`/`off`/`once`/`fire`.
 */
export interface Emitter<TMap, TPlayer> {
	on<K extends keyof TMap & string>( type: K, handler: EventHandler<TMap, K, TPlayer>, opts?: ListenerOptions ): Dispose
	on( type: '*', handler: WildcardHandler<TMap, TPlayer>, opts?: ListenerOptions ): Dispose
	on<T extends string>( type: CustomEventName<TMap, T>, handler: ( e: CustomPlayerEvent<TPlayer> ) => void, opts?: ListenerOptions ): Dispose

	once<K extends keyof TMap & string>( type: K, handler: EventHandler<TMap, K, TPlayer>, opts?: ListenerOptions ): Dispose
	once( type: '*', handler: WildcardHandler<TMap, TPlayer>, opts?: ListenerOptions ): Dispose
	once<T extends string>( type: CustomEventName<TMap, T>, handler: ( e: CustomPlayerEvent<TPlayer> ) => void, opts?: ListenerOptions ): Dispose

	/** Removes `handler` from `type`, or every handler for `type` when `handler` is omitted. */
	off<K extends keyof TMap & string>( type: K, handler?: EventHandler<TMap, K, TPlayer> ): void
	off( type: '*', handler?: WildcardHandler<TMap, TPlayer> ): void
	off<T extends string>( type: CustomEventName<TMap, T>, handler?: ( e: CustomPlayerEvent<TPlayer> ) => void ): void

	/** Dispatches an event and returns it, so callers can check `defaultPrevented` on `'before:*'` events. */
	fire<K extends keyof TMap & string>( type: K, ...args: [...EventDetailArgs<TMap, K>, nativeEvent?: Event] ): PlayerEvent<TMap, K, TPlayer>
	fire<T extends string>( type: CustomEventName<TMap, T>, detail?: unknown, nativeEvent?: Event ): CustomPlayerEvent<TPlayer>

	/** Removes every listener, wildcard ones included. */
	clear(): void
	/** The number of listeners for `type`, or for all types when omitted. */
	listenerCount( type?: string ): number
}

type InternalHandler<TPlayer> = ( e: CustomPlayerEvent<TPlayer> ) => void

interface Listener<TPlayer> {
	handler: InternalHandler<TPlayer>
	once: boolean
	// Cleared on removal so a listener removed mid-dispatch is skipped by the in-flight `fire`.
	active: boolean
	detachSignal?: () => void
}

const WILDCARD = '*'

export function createEmitter<TMap, TPlayer> ( options: EmitterOptions<TPlayer> ): Emitter<TMap, TPlayer> {
	const log = options.logger.child( 'events' )
	const listeners = new Map<string, Listener<TPlayer>[]>()

	const remove = ( type: string, listener: Listener<TPlayer> ): void => {
		if ( !listener.active ) return
		listener.active = false
		listener.detachSignal?.()

		const list = listeners.get( type )
		if ( !list ) return

		const index = list.indexOf( listener )
		if ( index !== -1 ) list.splice( index, 1 )
		if ( list.length === 0 ) listeners.delete( type )
	}

	const add = ( type: string, handler: InternalHandler<TPlayer>, once: boolean, opts?: ListenerOptions ): Dispose => {
		const signal = opts?.signal
		if ( signal?.aborted ) return () => {}

		const listener: Listener<TPlayer> = { handler, once, active: true }
		const dispose = () => remove( type, listener )

		if ( signal ) {
			signal.addEventListener( 'abort', dispose, { once: true } )
			listener.detachSignal = () => signal.removeEventListener( 'abort', dispose )
		}

		const list = listeners.get( type )
		if ( list ) list.push( listener )
		else listeners.set( type, [listener] )

		return dispose
	}

	const createEvent = ( type: string, detail: unknown, nativeEvent?: Event ): CustomPlayerEvent<TPlayer> => {
		const cancelable = type.startsWith( 'before:' )
		let defaultPrevented = false

		return {
			type,
			detail,
			player: options.getPlayer(),
			nativeEvent,
			// Same clock as `Event.timeStamp`, so it compares directly with `nativeEvent.timeStamp`.
			timeStamp: performance.now(),
			get defaultPrevented () {
				return defaultPrevented
			},
			preventDefault () {
				if ( cancelable ) defaultPrevented = true
			},
		}
	}

	const dispatch = ( type: string, list: Listener<TPlayer>[], event: CustomPlayerEvent<TPlayer> ): void => {
		for ( const listener of list ) {
			if ( !listener.active ) continue
			if ( listener.once ) remove( type, listener )

			try {
				listener.handler( event )
			} catch ( error ) {
				log.error( `"${event.type}" handler threw`, error )
			}
		}
	}

	function on ( type: string, handler: InternalHandler<TPlayer>, opts?: ListenerOptions ): Dispose {
		return add( type, handler, false, opts )
	}

	function once ( type: string, handler: InternalHandler<TPlayer>, opts?: ListenerOptions ): Dispose {
		return add( type, handler, true, opts )
	}

	function off ( type: string, handler?: InternalHandler<TPlayer> ): void {
		const list = listeners.get( type )
		if ( !list ) return

		for ( const listener of [...list] ) {
			if ( !handler || listener.handler === handler ) remove( type, listener )
		}
	}

	function fire ( type: string, detail?: unknown, nativeEvent?: Event ): CustomPlayerEvent<TPlayer> {
		const event = createEvent( type, detail, nativeEvent )

		// Snapshot both lists up front: listeners added during dispatch wait for the next `fire`.
		const specific = [...( listeners.get( type ) ?? [] )]
		const wildcard = type === WILDCARD ? [] : [...( listeners.get( WILDCARD ) ?? [] )]

		dispatch( type, specific, event )
		dispatch( WILDCARD, wildcard, event )

		return event
	}

	function clear (): void {
		for ( const [type, list] of [...listeners] ) {
			for ( const listener of [...list] ) remove( type, listener )
		}
	}

	function listenerCount ( type?: string ): number {
		if ( type !== undefined ) return listeners.get( type )?.length ?? 0

		let count = 0
		for ( const list of listeners.values() ) count += list.length
		return count
	}

	// The implementations accept the widest (custom-event) shapes; `Emitter`'s overloads narrow them for callers.
	return { on, once, off, fire, clear, listenerCount } as unknown as Emitter<TMap, TPlayer>
}
