import { describe, expect, it, vi } from 'vitest'
import { createLogger, type LogEntry } from '../../shared/logger'
import { mergeKeyboardLayers, resolveKeyboardOptions } from './resolve'
import type { KeyboardLayer } from './types'

const setup = () => {
	const entries: LogEntry[] = []
	const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ), 'video-player' )
	const resolve = ( ...layers: KeyboardLayer[] ) => resolveKeyboardOptions( layers, logger )
	return { entries, resolve }
}

const keysOf = ( bindings: { binding: string }[] ) => bindings.map( ( { binding } ) => binding )

describe( 'resolveKeyboardOptions', () => {
	it( 'uses the built-in defaults, enabled, with focus scope', () => {
		const { resolve, entries } = setup()
		const keyboard = resolve()

		expect( keyboard.enabled ).toBe( true )
		expect( keyboard.scope ).toBe( 'focus' )
		expect( keysOf( keyboard.bindings.togglePlay ) ).toEqual( [' ', 'k'] )
		expect( keyboard.bindings.togglePlay[0].parsed ).toMatchObject( { key: ' ', matchBy: 'key' } )
		expect( keyboard.actions ).toEqual( [] )
		expect( entries ).toEqual( [] )
	} )

	it( 'applies layers in order, each replacing an action\'s bindings entirely', () => {
		const { resolve } = setup()
		const keyboard = resolve(
			{ bindings: { togglePlay: 'Enter', toggleMute: ['m', 'Shift+m'] }, scope: 'hover' },
			{ bindings: { togglePlay: ['x', 'y'] }, scope: 'global' },
		)

		expect( keysOf( keyboard.bindings.togglePlay ) ).toEqual( ['x', 'y'] )
		expect( keysOf( keyboard.bindings.toggleMute ) ).toEqual( ['m', 'Shift+m'] )
		expect( keyboard.scope ).toBe( 'global' )
	} )

	it( 'unbinds an action set to null, and a later layer can bind it again', () => {
		const { resolve } = setup()

		expect( resolve( { bindings: { toggleMute: null } } ).bindings.toggleMute ).toEqual( [] )
		expect( keysOf( resolve( { bindings: { toggleMute: null } }, { bindings: { toggleMute: 'u' } } ).bindings.toggleMute ) ).toEqual( ['u'] )
	} )

	it( 'disables with false or enabled: false; true re-enables', () => {
		const { resolve } = setup()

		expect( resolve( false ).enabled ).toBe( false )
		expect( resolve( { enabled: false }, { bindings: { toggleMute: 'u' } } ).enabled ).toBe( false )
		expect( resolve( false, true ).enabled ).toBe( true )
	} )

	it( 'gives a conflicting key to the later layer and warns once', () => {
		const { resolve, entries } = setup()
		const layer = { bindings: { toggleMute: 'k' } }
		const keyboard = resolve( layer )
		resolve( layer )

		expect( keysOf( keyboard.bindings.togglePlay ) ).toEqual( [' '] )
		expect( keysOf( keyboard.bindings.toggleMute ) ).toEqual( ['k'] )
		expect( entries ).toHaveLength( 1 )
		expect( entries[0] ).toMatchObject( { level: 'warn', scope: 'video-player:keyboard' } )
		expect( entries[0].message ).toContain( '"k" is bound to both "togglePlay" and "toggleMute"' )
	} )

	it( 'treats bindings that match the same key press as a conflict', () => {
		const { resolve, entries } = setup()
		// 'K' and 'Shift+?' match the same presses as the default 'k' and '?'.
		const keyboard = resolve( { bindings: { toggleMute: 'K', toggleCaptions: 'Shift+?' } } )

		expect( keysOf( keyboard.bindings.togglePlay ) ).toEqual( [' '] )
		expect( keyboard.bindings.showShortcuts ).toEqual( [] )
		expect( entries ).toHaveLength( 2 )
	} )

	it( 'logs an invalid binding and keeps the valid ones, without throwing', () => {
		const { resolve, entries } = setup()
		const keyboard = resolve( { bindings: { toggleMute: ['Foo+m', 'u', 'Ctrl+'] } } )

		expect( keysOf( keyboard.bindings.toggleMute ) ).toEqual( ['u'] )
		expect( entries.map( ( { level } ) => level ) ).toEqual( ['error', 'error'] )
		expect( entries[0].message ).toContain( 'unknown modifier "Foo"' )
	} )

	describe( 'custom actions', () => {
		const handler = vi.fn()

		it( 'fills in defaults for label, group, repeat and preventDefault', () => {
			const { resolve } = setup()
			const [action] = resolve( { actions: { bookmark: { keys: 'b', handler } } } ).actions

			expect( action ).toMatchObject( { name: 'bookmark', label: 'bookmark', group: 'Custom', repeat: false, preventDefault: true, handler } )
			expect( keysOf( action.bindings ) ).toEqual( ['b'] )
		} )

		it( 'merges per name, and null removes an action from an earlier layer', () => {
			const { resolve } = setup()
			const keyboard = resolve(
				{ actions: { bookmark: { keys: 'b', handler }, note: { keys: 'n', handler } } },
				{ actions: { bookmark: { keys: 'Shift+b', handler, label: 'Bookmark' }, note: null } },
			)

			expect( keyboard.actions.map( ( { name, label } ) => [name, label] ) ).toEqual( [['bookmark', 'Bookmark']] )
			expect( keysOf( keyboard.actions[0].bindings ) ).toEqual( ['Shift+b'] )
		} )

		it( 'wins a key over a built-in, even from an earlier layer', () => {
			const { resolve, entries } = setup()
			const keyboard = resolve( { actions: { bookmark: { keys: 'm', handler } } }, { bindings: { toggleMute: 'm' } } )

			expect( keyboard.bindings.toggleMute ).toEqual( [] )
			expect( keysOf( keyboard.actions[0].bindings ) ).toEqual( ['m'] )
			expect( entries[0].message ).toContain( '"bookmark" keeps it' )
		} )

		it( 'ignores an action named like a built-in, with an error', () => {
			const { resolve, entries } = setup()
			const keyboard = resolve( { actions: { togglePlay: { keys: 'b', handler } } } )

			expect( keyboard.actions ).toEqual( [] )
			expect( keysOf( keyboard.bindings.togglePlay ) ).toEqual( [' ', 'k'] )
			expect( entries[0] ).toMatchObject( { level: 'error' } )
		} )
	} )
} )

describe( 'mergeKeyboardLayers', () => {
	it( 'merges per action and keeps earlier settings the next layer leaves out', () => {
		const merged = mergeKeyboardLayers( { scope: 'hover', bindings: { togglePlay: 'x', toggleMute: 'u' } }, { bindings: { togglePlay: null } } )

		expect( merged ).toMatchObject( { scope: 'hover', bindings: { togglePlay: null, toggleMute: 'u' } } )
		expect( mergeKeyboardLayers( merged, false ) ).toMatchObject( { enabled: false, scope: 'hover' } )
	} )
} )
