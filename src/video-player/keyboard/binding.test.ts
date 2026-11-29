import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectPlatform, matchesBinding, parseBinding, type KeyEventLike, type KeyboardPlatform } from './binding'

const keyEvent = ( init: Partial<KeyEventLike> ): KeyEventLike => ( {
	key: '',
	code: '',
	shiftKey: false,
	altKey: false,
	ctrlKey: false,
	metaKey: false,
	...init,
} )

const matches = ( binding: string, init: Partial<KeyEventLike>, platform: KeyboardPlatform = 'other' ): boolean =>
	matchesBinding( keyEvent( init ), parseBinding( binding ), platform )

describe( 'parseBinding', () => {
	it( 'parses a bare key', () => {
		expect( parseBinding( 'k' ) ).toEqual( { key: 'k', matchBy: 'key', shift: false, alt: false, ctrl: false, meta: false, mod: false } )
	} )

	it( 'lowercases letter keys', () => {
		expect( parseBinding( 'K' ).key ).toBe( 'k' )
	} )

	it( 'parses modifiers in any order and case', () => {
		expect( parseBinding( 'alt+Shift+ArrowRight' ) ).toMatchObject( { key: 'ArrowRight', matchBy: 'key', shift: true, alt: true } )
		expect( parseBinding( 'Mod+k' ) ).toMatchObject( { key: 'k', mod: true, ctrl: false, meta: false } )
		expect( parseBinding( 'Ctrl+Meta+x' ) ).toMatchObject( { ctrl: true, meta: true } )
	} )

	it( 'treats " " and "Space" as the same key', () => {
		expect( parseBinding( ' ' ) ).toEqual( parseBinding( 'Space' ) )
		expect( parseBinding( 'Space' ).key ).toBe( ' ' )
	} )

	it( 'matches KeyX and DigitN by code', () => {
		expect( parseBinding( 'KeyM' ) ).toMatchObject( { key: 'KeyM', matchBy: 'code' } )
		expect( parseBinding( 'Digit5' ) ).toMatchObject( { key: 'Digit5', matchBy: 'code' } )
	} )

	it( 'parses the "+" key', () => {
		expect( parseBinding( '+' ).key ).toBe( '+' )
		expect( parseBinding( 'Shift++' ) ).toMatchObject( { key: '+', shift: true } )
	} )

	it.each( [
		['', /missing key/],
		['Ctrl+', /missing key/],
		['Foo+k', /unknown modifier "Foo"/],
		['Shift+Shift+k', /modifier "Shift" is repeated/],
		['Ctrl+Shift', /"Shift" is a modifier/],
		['arrowright', /unknown key "arrowright"/],
		['Ctrl+Arrow-Right', /unknown key/],
	] )( 'throws for %j', ( binding, message ) => {
		expect( () => parseBinding( binding ) ).toThrow( message )
	} )
} )

describe( 'matchesBinding', () => {
	describe( 'letters', () => {
		it( 'matches case-insensitively', () => {
			expect( matches( 'k', { key: 'k' } ) ).toBe( true )
			expect( matches( 'k', { key: 'K' } ) ).toBe( true ) // Caps Lock
			expect( matches( 'K', { key: 'k' } ) ).toBe( true )
		} )

		it( 'requires Shift to match exactly', () => {
			expect( matches( 'k', { key: 'K', shiftKey: true } ) ).toBe( false )
			expect( matches( 'Shift+k', { key: 'K', shiftKey: true } ) ).toBe( true )
			expect( matches( 'Shift+k', { key: 'k' } ) ).toBe( false )
		} )

		it( 'does not match a different letter', () => {
			expect( matches( 'k', { key: 'j' } ) ).toBe( false )
		} )
	} )

	describe( 'Space', () => {
		it( 'matches " " and "Space" bindings against event.key " "', () => {
			expect( matches( ' ', { key: ' ', code: 'Space' } ) ).toBe( true )
			expect( matches( 'Space', { key: ' ', code: 'Space' } ) ).toBe( true )
		} )

		it( 'does not ignore Shift', () => {
			expect( matches( ' ', { key: ' ', shiftKey: true } ) ).toBe( false )
		} )
	} )

	describe( 'named keys', () => {
		it( 'match event.key exactly', () => {
			expect( matches( 'ArrowRight', { key: 'ArrowRight' } ) ).toBe( true )
			expect( matches( 'Home', { key: 'Home' } ) ).toBe( true )
			expect( matches( 'ArrowRight', { key: 'ArrowLeft' } ) ).toBe( false )
		} )

		it( 'require Shift to match exactly', () => {
			expect( matches( 'ArrowRight', { key: 'ArrowRight', shiftKey: true } ) ).toBe( false )
			expect( matches( 'Shift+ArrowRight', { key: 'ArrowRight', shiftKey: true } ) ).toBe( true )
			expect( matches( 'Shift+ArrowRight', { key: 'ArrowRight' } ) ).toBe( false )
		} )
	} )

	describe( 'code bindings', () => {
		it( 'match the physical key regardless of layout', () => {
			// AZERTY: the key in the QWERTY "M" position produces ','.
			expect( matches( 'KeyM', { key: ',', code: 'KeyM' } ) ).toBe( true )
			expect( matches( 'm', { key: ',', code: 'KeyM' } ) ).toBe( false )
			expect( matches( 'KeyM', { key: 'm', code: 'Semicolon' } ) ).toBe( false )
		} )

		it( 'match DigitN by code even when Shift changes the character', () => {
			expect( matches( 'Shift+Digit1', { key: '!', code: 'Digit1', shiftKey: true } ) ).toBe( true )
			expect( matches( 'Digit1', { key: '!', code: 'Digit1', shiftKey: true } ) ).toBe( false )
		} )
	} )

	describe( 'Ctrl / Alt / Meta', () => {
		it( 'must not be held when the binding omits them', () => {
			expect( matches( 'f', { key: 'f', ctrlKey: true } ) ).toBe( false )
			expect( matches( 'f', { key: 'f', altKey: true } ) ).toBe( false )
			expect( matches( 'f', { key: 'f', metaKey: true } ) ).toBe( false )
		} )

		it( 'must be held when the binding includes them', () => {
			expect( matches( 'Ctrl+f', { key: 'f', ctrlKey: true } ) ).toBe( true )
			expect( matches( 'Ctrl+f', { key: 'f' } ) ).toBe( false )
			expect( matches( 'Alt+f', { key: 'f', altKey: true } ) ).toBe( true )
			expect( matches( 'Meta+f', { key: 'f', metaKey: true } ) ).toBe( true )
		} )

		it( 'must match exactly, with no extra modifiers', () => {
			expect( matches( 'Ctrl+f', { key: 'f', ctrlKey: true, altKey: true } ) ).toBe( false )
			expect( matches( 'Ctrl+f', { key: 'f', ctrlKey: true, metaKey: true } ) ).toBe( false )
		} )
	} )

	describe( 'Mod', () => {
		it( 'is Meta on mac', () => {
			expect( matches( 'Mod+k', { key: 'k', metaKey: true }, 'mac' ) ).toBe( true )
			expect( matches( 'Mod+k', { key: 'k', ctrlKey: true }, 'mac' ) ).toBe( false )
		} )

		it( 'is Ctrl elsewhere', () => {
			expect( matches( 'Mod+k', { key: 'k', ctrlKey: true }, 'other' ) ).toBe( true )
			expect( matches( 'Mod+k', { key: 'k', metaKey: true }, 'other' ) ).toBe( false )
		} )
	} )

	describe( 'single non-letter characters', () => {
		it( 'ignore Shift, which is part of typing them', () => {
			expect( matches( '?', { key: '?', code: 'Slash', shiftKey: true } ) ).toBe( true )
			expect( matches( '?', { key: '?' } ) ).toBe( true )
			expect( matches( '>', { key: '>', code: 'Period', shiftKey: true } ) ).toBe( true )
			expect( matches( '<', { key: '<', code: 'Comma', shiftKey: true } ) ).toBe( true )
		} )

		it( 'still require exact Ctrl / Alt / Meta', () => {
			expect( matches( '?', { key: '?', shiftKey: true, ctrlKey: true } ) ).toBe( false )
		} )

		it( 'match event.key exactly', () => {
			expect( matches( '.', { key: '.' } ) ).toBe( true )
			expect( matches( '.', { key: ',' } ) ).toBe( false )
			expect( matches( '5', { key: '5', code: 'Digit5' } ) ).toBe( true )
		} )
	} )

	it( 'accepts a real KeyboardEvent', () => {
		const event = new KeyboardEvent( 'keydown', { key: 'K', code: 'KeyK', shiftKey: true } )
		expect( matchesBinding( event, parseBinding( 'Shift+k' ), 'other' ) ).toBe( true )
	} )
} )

describe( 'detectPlatform', () => {
	afterEach( () => {
		vi.unstubAllGlobals()
	} )

	it( 'returns "other" without a navigator (SSR)', () => {
		vi.stubGlobal( 'navigator', undefined )
		expect( detectPlatform() ).toBe( 'other' )
	} )

	it( 'prefers userAgentData.platform', () => {
		vi.stubGlobal( 'navigator', { userAgentData: { platform: 'macOS' }, platform: 'Win32' } )
		expect( detectPlatform() ).toBe( 'mac' )
	} )

	it.each( [
		['MacIntel', 'mac'],
		['iPhone', 'mac'],
		['iPad', 'mac'],
		['Win32', 'other'],
		['Linux x86_64', 'other'],
		['', 'other'],
	] as const )( 'maps navigator.platform %j to %j', ( platform, expected ) => {
		vi.stubGlobal( 'navigator', { platform } )
		expect( detectPlatform() ).toBe( expected )
	} )
} )
