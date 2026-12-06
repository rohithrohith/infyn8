import { afterEach, describe, expect, it } from 'vitest'
import { INTERACTION_AREA_ATTRIBUTE, SHORTCUTS_OVERLAY_ATTRIBUTE, shouldIgnore } from './guard'
import type { KeyboardAction } from './defaults'
import type { ResolvedCustomKeyboardAction } from './types'

type Action = KeyboardAction | ResolvedCustomKeyboardAction | null

// `composedPath()` is only filled in while an event is being dispatched, so check from inside a listener.
function check ( target: Element, init: KeyboardEventInit, action: Action = 'seekForward', before?: ( event: KeyboardEvent ) => void ): boolean {
	let ignored: boolean | undefined
	const host = target.getRootNode() instanceof ShadowRoot ? ( target.getRootNode() as ShadowRoot ).host : target
	host.addEventListener( 'keydown', ( event ) => {
		before?.( event as KeyboardEvent )
		ignored = shouldIgnore( event as KeyboardEvent, action )
	}, { once: true } )
	target.dispatchEvent( new KeyboardEvent( 'keydown', { bubbles: true, cancelable: true, composed: true, ...init } ) )
	if ( ignored === undefined ) throw new Error( 'listener did not run' )
	return ignored
}

function mount ( html: string ): Element {
	document.body.innerHTML = html
	const target = document.querySelector( '#target' )
	if ( !target ) throw new Error( 'no #target' )
	return target
}

const custom = ( repeat: boolean ): ResolvedCustomKeyboardAction => ( {
	name: 'bookmark', bindings: [], handler: () => {}, label: 'bookmark', group: 'Custom', repeat, preventDefault: true,
} )

afterEach( () => {
	document.body.innerHTML = ''
} )

describe( 'shouldIgnore', () => {
	it( 'allows a plain key on the player', () => {
		expect( check( mount( '<div id="target" tabindex="0"></div>' ), { key: 'ArrowRight' } ) ).toBe( false )
	} )

	it( 'ignores an event whose default is already prevented', () => {
		expect( check( mount( '<div id="target"></div>' ), { key: 'k' }, 'togglePlay', ( event ) => event.preventDefault() ) ).toBe( true )
	} )

	it( 'ignores keys during IME composition', () => {
		expect( check( mount( '<div id="target"></div>' ), { key: 'k', isComposing: true } ) ).toBe( true )
	} )

	it.each( [
		['a text input', '<input id="target" type="text">'],
		['a textarea', '<textarea id="target"></textarea>'],
		['a select', '<select id="target"></select>'],
		['a contenteditable element', '<div contenteditable="true"><span id="target"></span></div>'],
	] )( 'ignores every key in %s', ( _, html ) => {
		expect( check( mount( html ), { key: 'k' }, 'togglePlay' ) ).toBe( true )
	} )

	it( 'allows keys inside contenteditable="false"', () => {
		expect( check( mount( '<div id="target" contenteditable="false"></div>' ), { key: 'k' }, 'togglePlay' ) ).toBe( false )
	} )

	it( 'sees the real target inside a shadow root', () => {
		const host = mount( '<div id="target"></div>' )
		const input = document.createElement( 'input' )
		host.attachShadow( { mode: 'open' } ).append( input )

		expect( check( input, { key: 'k' }, 'togglePlay' ) ).toBe( true )
	} )

	describe.each( [
		['a range input', '<input id="target" type="range">'],
		['a [role=slider]', '<div id="target" role="slider" tabindex="0"></div>'],
	] )( 'on %s', ( _, html ) => {
		it.each( ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'] )( 'ignores %s', ( key ) => {
			expect( check( mount( html ), { key } ) ).toBe( true )
		} )

		it( 'allows other keys', () => {
			expect( check( mount( html ), { key: 'k' }, 'togglePlay' ) ).toBe( false )
		} )
	} )

	describe.each( ['menu', 'listbox', 'dialog'] )( 'inside [role=%s]', ( role ) => {
		const html = `<div role="${role}"><div id="target" tabindex="0"></div></div>`

		it.each( ['ArrowDown', 'Enter', ' ', 'Escape'] )( 'ignores %j', ( key ) => {
			expect( check( mount( html ), { key } ) ).toBe( true )
		} )

		it( 'allows other keys', () => {
			expect( check( mount( html ), { key: 'm' }, 'toggleMute' ) ).toBe( false )
		} )
	} )

	it.each( ['ArrowRight', 'Escape'] )( 'allows %s inside the shortcuts overlay dialog', ( key ) => {
		const target = mount( `<div role="dialog" ${SHORTCUTS_OVERLAY_ATTRIBUTE}><div id="target" tabindex="0"></div></div>` )

		expect( check( target, { key } ) ).toBe( false )
	} )

	it.each( [
		['a button', '<button id="target"></button>'],
		['a [role=button]', '<div id="target" role="button" tabindex="0"></div>'],
	] )( 'ignores Space and Enter on %s, but not other keys', ( _, html ) => {
		expect( check( mount( html ), { key: ' ' }, 'togglePlay' ) ).toBe( true )
		expect( check( mount( html ), { key: 'Enter' }, 'togglePlay' ) ).toBe( true )
		expect( check( mount( html ), { key: 'k' }, 'togglePlay' ) ).toBe( false )
	} )

	it( 'lets Space through on the video area, which is a [role=button] but leaves keys to the shortcuts', () => {
		const area = `<div id="target" role="button" tabindex="0" ${INTERACTION_AREA_ATTRIBUTE}></div>`
		expect( check( mount( area ), { key: ' ' }, 'togglePlay' ) ).toBe( false )
	} )

	it( 'still ignores Space on a real button inside the video area', () => {
		const html = `<div role="button" tabindex="0" ${INTERACTION_AREA_ATTRIBUTE}><button id="target"></button></div>`
		expect( check( mount( html ), { key: ' ' }, 'togglePlay' ) ).toBe( true )
	} )

	it( 'ignores held-key repeats of toggles, but not of other actions', () => {
		const target = mount( '<div id="target"></div>' )

		expect( check( target, { key: 'k', repeat: true }, 'togglePlay' ) ).toBe( true )
		expect( check( target, { key: '?', repeat: true }, 'showShortcuts' ) ).toBe( true )
		expect( check( target, { key: 'ArrowRight', repeat: true }, 'seekForward' ) ).toBe( false )
	} )

	it( 'ignores repeats of a custom action unless it sets repeat', () => {
		const target = mount( '<div id="target"></div>' )

		expect( check( target, { key: 'b', repeat: true }, custom( false ) ) ).toBe( true )
		expect( check( target, { key: 'b', repeat: true }, custom( true ) ) ).toBe( false )
	} )

	it( 'ignores Ctrl, Alt or Meta when no binding uses them', () => {
		const target = mount( '<div id="target"></div>' )

		expect( check( target, { key: 'f', ctrlKey: true }, null ) ).toBe( true )
		expect( check( target, { key: 'f', altKey: true }, null ) ).toBe( true )
		expect( check( target, { key: 'f', metaKey: true }, null ) ).toBe( true )
		expect( check( target, { key: 'k', ctrlKey: true }, 'togglePlay' ) ).toBe( false )
	} )
} )
