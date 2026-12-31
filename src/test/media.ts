/**
 * jsdom does not implement media playback: `play()`/`pause()`/`load()` log
 * "not implemented" and the readonly state never changes. These stubs replace
 * them on `HTMLMediaElement.prototype` with a small in-memory model so tests
 * can drive a `<video>`/`<audio>` element.
 *
 * Call `installMediaStubs()` in `beforeEach` and the returned restore function
 * in `afterEach`. State changes made with `setMediaState` do not fire events;
 * use `dispatchMediaEvent` to emit the matching event when a test needs it.
 *
 * jsdom has no text track support either, so `textTracks`, `addTextTrack()` and
 * a global `VTTCue` are stubbed too. Cues never become active on their own;
 * use `setActiveCues` to activate some and fire `cuechange`.
 */

export type MediaState = {
	currentTime: number
	duration: number
	paused: boolean
	readyState: number
	seeking: boolean
	/** `[start, end]` pairs, read back through `seekable` as a TimeRanges. */
	seekable: [number, number][]
	/** `[start, end]` pairs, read back through `buffered` as a TimeRanges. */
	buffered: [number, number][]
	error: MediaError | null
	/** Read back through `videoWidth` / `videoHeight` on a `<video>`. */
	videoWidth: number
	videoHeight: number
}

const initialState = (): MediaState => ( {
	currentTime: 0,
	duration: NaN,
	paused: true,
	readyState: 0,
	seeking: false,
	seekable: [],
	buffered: [],
	error: null,
	videoWidth: 0,
	videoHeight: 0,
} )

const states = new WeakMap<HTMLMediaElement, MediaState>()

const stateOf = ( media: HTMLMediaElement ): MediaState => {
	let state = states.get( media )
	if ( !state ) {
		state = initialState()
		states.set( media, state )
	}
	return state
}

class StubCue extends EventTarget {
	id = ''
	pauseOnExit = false
	onexit: ( ( this: TextTrackCue, ev: Event ) => unknown ) | null = null
	track: TextTrack | null = null
	startTime: number
	endTime: number
	text: string

	constructor ( startTime: number, endTime: number, text: string ) {
		super()
		this.startTime = startTime
		this.endTime = endTime
		this.text = text
	}
}

class StubCueList {
	#cues: TextTrackCue[] = []

	constructor ( cues: TextTrackCue[] = [] ) {
		this.#cues = cues
	}

	get length (): number {
		return this.#cues.length
	}

	getCueById ( id: string ): TextTrackCue | null {
		return this.#cues.find( ( cue ) => cue.id === id ) ?? null
	}

	add ( cue: TextTrackCue ): void {
		this.#cues.push( cue )
	}

	remove ( cue: TextTrackCue ): void {
		this.#cues = this.#cues.filter( ( entry ) => entry !== cue )
	}

	[Symbol.iterator] (): Iterator<TextTrackCue> {
		return this.#cues[Symbol.iterator]()
	}
}

class StubTextTrack extends EventTarget {
	id = ''
	mode: TextTrackMode = 'disabled'
	inBandMetadataTrackDispatchType = ''
	oncuechange = null
	cues = new StubCueList()
	activeCues = new StubCueList()
	kind: TextTrackKind
	label: string
	language: string

	constructor ( kind: TextTrackKind, label = '', language = '' ) {
		super()
		this.kind = kind
		this.label = label
		this.language = language
	}

	addCue ( cue: TextTrackCue ): void {
		this.cues.add( cue )
	}

	removeCue ( cue: TextTrackCue ): void {
		this.cues.remove( cue )
	}
}

class StubTextTrackList extends EventTarget {
	#tracks: TextTrack[] = []
	onaddtrack = null
	onchange = null
	onremovetrack = null

	get length (): number {
		return this.#tracks.length
	}

	getTrackById ( id: string ): TextTrack | null {
		return this.#tracks.find( ( track ) => track.id === id ) ?? null
	}

	add ( track: TextTrack ): void {
		this.#tracks.push( track )
		this.dispatchEvent( new Event( 'addtrack' ) )
	}

	[Symbol.iterator] (): Iterator<TextTrack> {
		return this.#tracks[Symbol.iterator]()
	}
}

const textTrackLists = new WeakMap<HTMLMediaElement, StubTextTrackList>()

const textTracksOf = ( media: HTMLMediaElement ): StubTextTrackList => {
	let list = textTrackLists.get( media )
	if ( !list ) {
		list = new StubTextTrackList()
		textTrackLists.set( media, list )
	}
	return list
}

const STUBBED_PROPERTIES = ['play', 'pause', 'load', 'currentTime', 'duration', 'paused', 'readyState', 'seeking', 'seekable', 'buffered', 'error', 'textTracks', 'addTextTrack'] as const

// jsdom defines these on HTMLVideoElement.prototype, where they'd shadow a stub on HTMLMediaElement.prototype.
const STUBBED_VIDEO_PROPERTIES = ['videoWidth', 'videoHeight'] as const

const toTimeRanges = ( ranges: [number, number][] ): TimeRanges => (
	{ length: ranges.length, start: ( index ) => ranges[index][0], end: ( index ) => ranges[index][1] }
)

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
	const videoProto = HTMLVideoElement.prototype
	const originals = new Map<string, PropertyDescriptor | undefined>(
		STUBBED_PROPERTIES.map( ( name ) => [name, Object.getOwnPropertyDescriptor( proto, name )] ),
	)
	const videoOriginals = new Map<string, PropertyDescriptor | undefined>(
		STUBBED_VIDEO_PROPERTIES.map( ( name ) => [name, Object.getOwnPropertyDescriptor( videoProto, name )] ),
	)
	const originalVTTCue = Object.getOwnPropertyDescriptor( globalThis, 'VTTCue' )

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
		seeking: stateAccessor( 'seeking' ),
		seekable: {
			configurable: true,
			get( this: HTMLMediaElement ): TimeRanges {
				return toTimeRanges( stateOf( this ).seekable )
			},
		},
		buffered: {
			configurable: true,
			get( this: HTMLMediaElement ): TimeRanges {
				return toTimeRanges( stateOf( this ).buffered )
			},
		},
		error: stateAccessor( 'error' ),
		textTracks: {
			configurable: true,
			get( this: HTMLMediaElement ) {
				return textTracksOf( this )
			},
		},
		addTextTrack: {
			configurable: true,
			writable: true,
			value( this: HTMLMediaElement, kind: TextTrackKind, label?: string, language?: string ): TextTrack {
				const track = new StubTextTrack( kind, label, language ) as unknown as TextTrack
				textTracksOf( this ).add( track )
				return track
			},
		},
	} )
	Object.defineProperties( videoProto, {
		videoWidth: stateAccessor( 'videoWidth' ),
		videoHeight: stateAccessor( 'videoHeight' ),
	} )
	Object.defineProperty( globalThis, 'VTTCue', { configurable: true, writable: true, value: StubCue } )

	return () => {
		for ( const [target, descriptors] of [[proto, originals], [videoProto, videoOriginals]] as const ) {
			for ( const [name, descriptor] of descriptors ) {
				if ( descriptor ) {
					Object.defineProperty( target, name, descriptor )
				} else {
					Reflect.deleteProperty( target, name )
				}
			}
		}
		if ( originalVTTCue ) {
			Object.defineProperty( globalThis, 'VTTCue', originalVTTCue )
		} else {
			Reflect.deleteProperty( globalThis, 'VTTCue' )
		}
	}
}

export const setMediaState = ( media: HTMLMediaElement, patch: Partial<MediaState> ): void => {
	Object.assign( stateOf( media ), patch )
}

export const dispatchMediaEvent = ( media: HTMLMediaElement, type: string ): void => {
	media.dispatchEvent( new Event( type ) )
}

/** Makes every `currentTime` write on `media` fire `seeking`, then `seeked` a task later, as a browser seek does. */
export const completeSeeks = ( media: HTMLMediaElement ): void => {
	Object.defineProperty( media, 'currentTime', {
		configurable: true,
		get: () => stateOf( media ).currentTime,
		set: ( value: number ) => {
			setMediaState( media, { currentTime: value, seeking: true } )
			dispatchMediaEvent( media, 'seeking' )
			setTimeout( () => {
				setMediaState( media, { seeking: false } )
				dispatchMediaEvent( media, 'seeked' )
			} )
		},
	} )
}

/**
 * Makes the cues with `cueIds` the track's active cues and fires `cuechange`, as playback reaching them would.
 * Cues that stop being active get their `onexit` called first, as in the browser.
 */
export const setActiveCues = ( track: TextTrack, cueIds: string[] ): void => {
	const active = Array.from( track.cues ?? [] ).filter( ( cue ) => cueIds.includes( cue.id ) )
	const exited = Array.from( track.activeCues ?? [] ).filter( ( cue ) => !active.includes( cue ) )
	exited.forEach( ( cue ) => cue.onexit?.call( cue, new Event( 'exit' ) ) )
	Object.assign( track, { activeCues: new StubCueList( active ) } )
	track.dispatchEvent( new Event( 'cuechange' ) )
}
