/**
 * jsdom does not implement media playback: `play()`/`pause()`/`load()` log
 * "not implemented" and the readonly state never changes. These stubs replace
 * them on `HTMLMediaElement.prototype` with a small in-memory model so tests
 * can drive a `<video>`/`<audio>` element.
 *
 * Call `installMediaStubs()` in `beforeEach` and the returned restore function
 * in `afterEach`. State changes made with `setMediaState` do not fire events;
 * use `dispatchMediaEvent` to emit the matching event when a test needs it.
 */

export type MediaState = {
	currentTime: number
	duration: number
	paused: boolean
	readyState: number
}

const initialState = (): MediaState => ( { currentTime: 0, duration: NaN, paused: true, readyState: 0 } )

const states = new WeakMap<HTMLMediaElement, MediaState>()

const stateOf = ( media: HTMLMediaElement ): MediaState => {
	let state = states.get( media )
	if ( !state ) {
		state = initialState()
		states.set( media, state )
	}
	return state
}

const STUBBED_PROPERTIES = ['play', 'pause', 'load', 'currentTime', 'duration', 'paused', 'readyState'] as const

const stateAccessor = ( key: keyof MediaState ): PropertyDescriptor => ( {
	configurable: true,
	get( this: HTMLMediaElement ) {
		return stateOf( this )[key]
	},
	set( this: HTMLMediaElement, value: never ) {
		stateOf( this )[key] = value
	},
} )

export const installMediaStubs = (): ( () => void ) => {
	const proto = HTMLMediaElement.prototype
	const originals = new Map<string, PropertyDescriptor | undefined>(
		STUBBED_PROPERTIES.map( ( name ) => [name, Object.getOwnPropertyDescriptor( proto, name )] ),
	)

	Object.defineProperties( proto, {
		play: {
			configurable: true,
			writable: true,
			value( this: HTMLMediaElement ): Promise<void> {
				const state = stateOf( this )
				if ( state.paused ) {
					state.paused = false
					this.dispatchEvent( new Event( 'play' ) )
				}
				return Promise.resolve()
			},
		},
		pause: {
			configurable: true,
			writable: true,
			value( this: HTMLMediaElement ): void {
				const state = stateOf( this )
				if ( !state.paused ) {
					state.paused = true
					this.dispatchEvent( new Event( 'pause' ) )
				}
			},
		},
		load: {
			configurable: true,
			writable: true,
			value( this: HTMLMediaElement ): void {
				states.set( this, initialState() )
			},
		},
		currentTime: stateAccessor( 'currentTime' ),
		duration: stateAccessor( 'duration' ),
		paused: stateAccessor( 'paused' ),
		readyState: stateAccessor( 'readyState' ),
	} )

	return () => {
		for ( const [name, descriptor] of originals ) {
			if ( descriptor ) {
				Object.defineProperty( proto, name, descriptor )
			} else {
				Reflect.deleteProperty( proto, name )
			}
		}
	}
}

export const setMediaState = ( media: HTMLMediaElement, patch: Partial<MediaState> ): void => {
	Object.assign( stateOf( media ), patch )
}

export const dispatchMediaEvent = ( media: HTMLMediaElement, type: string ): void => {
	media.dispatchEvent( new Event( type ) )
}
