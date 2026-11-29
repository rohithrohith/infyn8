import type { KeyboardScope } from './types'

export interface KeyboardScopeTarget {
	/** The player's root element. */
	container: HTMLElement
	/** Read on every key press, so a changed `keyboard.scope` applies without re-registering. */
	getScope: () => KeyboardScope
	/** Runs the player's shortcut dispatcher. */
	handle: ( event: KeyboardEvent ) => void
}

interface Entry extends KeyboardScopeTarget {
	hovered: boolean
	/** Order of the last `pointerdown` / `focusin` inside the player; `0` before any. */
	interactedAt: number
}

const entries: Entry[] = []
let interactions = 0
let controller: AbortController | null = null

// The entry whose container comes first in `path`, i.e. the innermost player the event happened in.
function entryInPath ( path: EventTarget[] ): Entry | undefined {
	let found: Entry | undefined
	let foundIndex = Infinity
	for ( const entry of entries ) {
		const index = path.indexOf( entry.container )
		if ( index !== -1 && index < foundIndex ) {
			found = entry
			foundIndex = index
		}
	}
	return found
}

/**
 * The one player that handles `event`: the player focus is in (whatever its scope), else a hovered `'hover'` /
 * `'global'` player, else the most recently interacted `'global'` player (the first registered one before any
 * interaction). Focus inside a player never falls through to another one, even when its shortcuts are disabled.
 */
function pickEntry ( event: KeyboardEvent ): Entry | undefined {
	const focused = entryInPath( event.composedPath() )
	if ( focused ) return focused

	const hovered = entries.find( ( entry ) => entry.hovered && entry.getScope() !== 'focus' )
	if ( hovered ) return hovered

	let latest: Entry | undefined
	for ( const entry of entries ) {
		if ( entry.getScope() === 'global' && ( !latest || entry.interactedAt > latest.interactedAt ) ) latest = entry
	}
	return latest
}

function listen () {
	controller = new AbortController()
	const { signal } = controller
	const markInteraction = ( event: Event ) => {
		const entry = entryInPath( event.composedPath() )
		if ( entry ) entry.interactedAt = ++interactions
	}

	// Bubble phase, so a handler inside the page that calls preventDefault() first is respected by the guard.
	document.addEventListener( 'keydown', ( event ) => pickEntry( event )?.handle( event ), { signal } )
	document.addEventListener( 'pointerdown', markInteraction, { capture: true, signal } )
	document.addEventListener( 'focusin', markInteraction, { capture: true, signal } )
}

/**
 * Registers a player with the page-wide keyboard registry: one set of document listeners shared by every player,
 * routing each key press to a single player by its `scope`. Returns a function that unregisters it.
 */
export function bindKeyboardScope ( target: KeyboardScopeTarget ): () => void {
	const entry: Entry = { ...target, hovered: false, interactedAt: 0 }
	const local = new AbortController()
	target.container.addEventListener( 'pointerenter', () => { entry.hovered = true }, { signal: local.signal } )
	target.container.addEventListener( 'pointerleave', () => { entry.hovered = false }, { signal: local.signal } )

	entries.push( entry )
	if ( !controller ) listen()

	return () => {
		local.abort()
		const index = entries.indexOf( entry )
		if ( index !== -1 ) entries.splice( index, 1 )
		if ( entries.length === 0 ) {
			controller?.abort()
			controller = null
		}
	}
}
