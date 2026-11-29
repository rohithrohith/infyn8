import { afterEach, describe, expect, it, vi } from 'vitest'
import { bindKeyboardScope } from './scope'
import type { KeyboardScope } from './types'

const unbinds: Array<() => void> = []

const player = ( scope: KeyboardScope ) => {
	const container = document.createElement( 'div' )
	const button = document.createElement( 'button' )
	container.append( button )
	document.body.append( container )
	const handle = vi.fn()
	unbinds.push( bindKeyboardScope( { container, getScope: () => scope, handle } ) )
	return { container, button, handle }
}

const press = ( target: EventTarget = document.body ) =>
	target.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'k', bubbles: true, composed: true } ) )

afterEach( () => {
	unbinds.splice( 0 ).forEach( ( unbind ) => unbind() )
	document.body.replaceChildren()
} )

describe( 'bindKeyboardScope', () => {
	it( 'routes a key to the player focus is in, whatever the other players scopes', () => {
		const a = player( 'focus' )
		const b = player( 'global' )

		press( a.button )

		expect( a.handle ).toHaveBeenCalledTimes( 1 )
		expect( b.handle ).not.toHaveBeenCalled()
	} )

	it( "ignores keys outside a 'focus' player, even while it is hovered", () => {
		const a = player( 'focus' )
		a.container.dispatchEvent( new Event( 'pointerenter' ) )

		press()

		expect( a.handle ).not.toHaveBeenCalled()
	} )

	it( "routes to a 'hover' player only while the pointer is over it", () => {
		const a = player( 'hover' )

		a.container.dispatchEvent( new Event( 'pointerenter' ) )
		press()
		a.container.dispatchEvent( new Event( 'pointerleave' ) )
		press()

		expect( a.handle ).toHaveBeenCalledTimes( 1 )
	} )

	it( "routes page-level keys to the most recently interacted 'global' player only", () => {
		const a = player( 'global' )
		const b = player( 'global' )

		press()
		expect( a.handle ).toHaveBeenCalledTimes( 1 )

		b.container.dispatchEvent( new Event( 'pointerdown', { bubbles: true, composed: true } ) )
		press()
		a.button.dispatchEvent( new FocusEvent( 'focusin', { bubbles: true, composed: true } ) )
		a.button.blur()
		press()

		expect( a.handle ).toHaveBeenCalledTimes( 2 )
		expect( b.handle ).toHaveBeenCalledTimes( 1 )
	} )

	it( 'prefers a hovered player over the last interacted global one', () => {
		const a = player( 'global' )
		const b = player( 'hover' )
		a.container.dispatchEvent( new Event( 'pointerdown', { bubbles: true, composed: true } ) )

		b.container.dispatchEvent( new Event( 'pointerenter' ) )
		press()

		expect( b.handle ).toHaveBeenCalledTimes( 1 )
		expect( a.handle ).not.toHaveBeenCalled()
	} )

	it( 'stops routing to a player once unbound, and to none after the last one', () => {
		const a = player( 'global' )
		const b = player( 'global' )

		unbinds.shift()?.()
		press()
		unbinds.shift()?.()
		press()

		expect( a.handle ).not.toHaveBeenCalled()
		expect( b.handle ).toHaveBeenCalledTimes( 1 )
	} )
} )
