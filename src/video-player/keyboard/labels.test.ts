import { describe, expect, it } from 'vitest'
import { createLogger } from '../../shared/logger'
import { DEFAULT_STRINGS } from '../strings'
import { formatBinding, getAriaKeyShortcuts, getShortcutLabel, toAriaKeyShortcuts } from './labels'
import { resolveKeyboardOptions } from './resolve'
import type { KeyboardLayer } from './types'

const resolve = ( ...layers: KeyboardLayer[] ) => resolveKeyboardOptions( layers, createLogger( () => ( { level: 'silent' } ) ) )

describe( 'formatBinding', () => {
	it( 'takes Space and the modifier names from the given strings; macOS keeps its symbols', () => {
		const keyNames = { ...DEFAULT_STRINGS, keySpace: 'स्पेस', keyCtrl: 'कंट्रोल', keyShift: 'शिफ्ट' }

		expect( formatBinding( 'Mod+Shift+k', 'other', keyNames ) ).toBe( 'कंट्रोल+शिफ्ट+K' )
		expect( formatBinding( ' ', 'mac', keyNames ) ).toBe( 'स्पेस' )
		expect( formatBinding( 'Mod+k', 'mac', keyNames ) ).toBe( '⌘K' )
	} )

	it( 'uses symbols without separators on macOS', () => {
		expect( formatBinding( 'Mod+k', 'mac' ) ).toBe( '⌘K' )
		expect( formatBinding( 'Ctrl+Alt+Shift+Meta+x', 'mac' ) ).toBe( '⌃⌥⇧⌘X' )
		expect( formatBinding( 'Shift+ArrowRight', 'mac' ) ).toBe( '⇧→' )
	} )

	it( 'uses names joined by + elsewhere', () => {
		expect( formatBinding( 'Mod+k', 'other' ) ).toBe( 'Ctrl+K' )
		expect( formatBinding( 'Meta+Shift+Alt+Ctrl+x', 'other' ) ).toBe( 'Ctrl+Alt+Shift+Meta+X' )
		expect( formatBinding( 'Shift+ArrowLeft', 'other' ) ).toBe( 'Shift+←' )
	} )

	it( 'names Space, arrows, code keys and other named keys', () => {
		expect( formatBinding( ' ', 'other' ) ).toBe( 'Space' )
		expect( formatBinding( 'ArrowUp', 'other' ) ).toBe( '↑' )
		expect( formatBinding( 'KeyM', 'other' ) ).toBe( 'M' )
		expect( formatBinding( 'Digit7', 'other' ) ).toBe( '7' )
		expect( formatBinding( 'Home', 'other' ) ).toBe( 'Home' )
	} )

	it( 'drops Shift where it is part of typing the key', () => {
		expect( formatBinding( 'Shift+?', 'other' ) ).toBe( '?' )
		expect( formatBinding( 'Shift+?', 'mac' ) ).toBe( '?' )
	} )
} )

describe( 'toAriaKeyShortcuts', () => {
	it( 'uses ARIA modifier names and event.key values', () => {
		expect( toAriaKeyShortcuts( 'Shift+ArrowRight', 'other' ) ).toBe( 'Shift+ArrowRight' )
		expect( toAriaKeyShortcuts( 'Ctrl+k', 'mac' ) ).toBe( 'Control+K' )
		expect( toAriaKeyShortcuts( 'KeyM', 'other' ) ).toBe( 'M' )
	} )

	it( 'resolves Mod per platform', () => {
		expect( toAriaKeyShortcuts( 'Mod+k', 'mac' ) ).toBe( 'Meta+K' )
		expect( toAriaKeyShortcuts( 'Mod+k', 'other' ) ).toBe( 'Control+K' )
	} )

	it( 'names Space and Plus', () => {
		expect( toAriaKeyShortcuts( ' ', 'other' ) ).toBe( 'Space' )
		expect( toAriaKeyShortcuts( 'Shift++', 'other' ) ).toBe( 'Plus' )
	} )
} )

describe( 'getShortcutLabel / getAriaKeyShortcuts', () => {
	it( 'labels the first binding and lists every binding once for aria', () => {
		const keyboard = resolve( { bindings: { toggleMute: ['m', 'KeyM', 'Mod+m'] } } )
		expect( getShortcutLabel( keyboard, 'togglePlay', 'other' ) ).toBe( 'Space' )
		expect( getAriaKeyShortcuts( keyboard, 'togglePlay', 'other' ) ).toBe( 'Space K' )
		expect( getAriaKeyShortcuts( keyboard, 'toggleMute', 'other' ) ).toBe( 'M Control+M' )
	} )

	it( 'covers custom actions', () => {
		const keyboard = resolve( { actions: { bookmark: { keys: ['Mod+b', 'b'], handler: () => {} } } } )
		expect( getShortcutLabel( keyboard, 'bookmark', 'mac' ) ).toBe( '⌘B' )
		expect( getAriaKeyShortcuts( keyboard, 'bookmark', 'mac' ) ).toBe( 'Meta+B B' )
	} )

	it( 'returns nothing for unbound or unknown actions, or when shortcuts are disabled', () => {
		const keyboard = resolve( { bindings: { togglePiP: null } } )
		expect( getShortcutLabel( keyboard, 'togglePiP', 'other' ) ).toBeNull()
		expect( getAriaKeyShortcuts( keyboard, 'togglePiP', 'other' ) ).toBeUndefined()
		expect( getShortcutLabel( keyboard, 'nope', 'other' ) ).toBeNull()
		expect( getShortcutLabel( resolve( false ), 'togglePlay', 'other' ) ).toBeNull()
	} )
} )
