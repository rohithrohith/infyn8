import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmitter } from '../../shared/events/emitter'
import { createLogger, type LogEntry } from '../../shared/logger'
import type { VideoPlayerEventMap } from '../events'
import type { VideoPlayerInstance } from '../instance'
import { handleKeyboardEvent, type KeyboardDispatchContext, type KeyboardPlayerActions } from './dispatcher'
import { resolveKeyboardOptions } from './resolve'
import type { KeyboardLayer } from './types'

function setup ( ...layers: KeyboardLayer[] ) {
	const entries: LogEntry[] = []
	const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ), 'video-player' )
	const emitter = createEmitter<VideoPlayerEventMap, VideoPlayerInstance>( { getPlayer: () => player, logger } )
	const player = { fire: emitter.fire } as VideoPlayerInstance

	const actions: KeyboardPlayerActions = {
		togglePlay: vi.fn( async () => {} ),
		seekPlusTen: vi.fn( () => 10 ),
		seekMinusTen: vi.fn( () => 10 ),
		stepVolume: vi.fn(),
		toggleMute: vi.fn(),
		toggleFullScreen: vi.fn( async () => {} ),
		handlePiPToggle: vi.fn( async () => {} ),
		toggleCaptions: vi.fn(),
		seekToPercent: vi.fn( () => 30 ),
		seekToStart: vi.fn( () => -42 ),
		seekToEnd: vi.fn( () => 58 ),
		speedUp: vi.fn(),
		speedDown: vi.fn(),
		frameStep: vi.fn( () => 1 / 30 ),
		nextChapter: vi.fn( () => 20 ),
		prevChapter: vi.fn( () => -5 ),
		triggerSeekFlash: vi.fn(),
	}
	const ctx: KeyboardDispatchContext = {
		keyboard: resolveKeyboardOptions( layers, logger ),
		platform: 'other',
		actions,
		player,
		logger: logger.child( 'keyboard' ),
		onShowShortcuts: vi.fn(),
	}

	const target = document.createElement( 'div' )
	target.tabIndex = 0
	document.body.append( target )

	// Dispatched for real, so the guard sees `composedPath()`.
	const press = ( init: KeyboardEventInit, on: Element = target ): KeyboardEvent => {
		const event = new KeyboardEvent( 'keydown', { bubbles: true, cancelable: true, composed: true, ...init } )
		on.addEventListener( 'keydown', ( e ) => handleKeyboardEvent( e as KeyboardEvent, ctx ), { once: true } )
		on.dispatchEvent( event )
		return event
	}

	return { actions, ctx, emitter, entries, press }
}

afterEach( () => {
	document.body.innerHTML = ''
} )

describe( 'handleKeyboardEvent', () => {
	let s: ReturnType<typeof setup>
	beforeEach( () => {
		s = setup()
	} )

	it.each( [
		[' ', 'togglePlay'],
		['k', 'togglePlay'],
		['m', 'toggleMute'],
		['f', 'toggleFullScreen'],
		['p', 'handlePiPToggle'],
		['c', 'toggleCaptions'],
		['>', 'speedUp'],
		['<', 'speedDown'],
	] as const )( '%j runs %s and prevents the default', ( key, action ) => {
		const event = s.press( { key } )

		expect( s.actions[action] ).toHaveBeenCalledOnce()
		expect( event.defaultPrevented ).toBe( true )
	} )

	it( 'steps the volume by 0.1 either way', () => {
		s.press( { key: 'ArrowUp' } )
		s.press( { key: 'ArrowDown' } )

		expect( s.actions.stepVolume ).toHaveBeenNthCalledWith( 1, 0.1 )
		expect( s.actions.stepVolume ).toHaveBeenNthCalledWith( 2, -0.1 )
	} )

	it( "seeks with source 'keyboard' and flashes the seconds actually moved", () => {
		s.press( { key: 'ArrowRight' } )
		s.press( { key: 'j' } )
		s.press( { key: 'Home' } )
		s.press( { key: 'ArrowRight', shiftKey: true } )

		expect( s.actions.seekPlusTen ).toHaveBeenCalledWith( 1, 'keyboard' )
		expect( s.actions.seekMinusTen ).toHaveBeenCalledWith( 1, 'keyboard' )
		expect( s.actions.seekToStart ).toHaveBeenCalledWith( 'keyboard' )
		expect( s.actions.nextChapter ).toHaveBeenCalledWith( 'keyboard' )
		expect( s.actions.seekPlusTen ).toHaveBeenCalledOnce()
		expect( vi.mocked( s.actions.triggerSeekFlash ).mock.calls ).toEqual( [['right', 10], ['left', 10], ['left', 42], ['right', 20]] )
	} )

	it( 'does not flash a seek that did not move', () => {
		vi.mocked( s.actions.seekPlusTen ).mockReturnValue( 0 )

		s.press( { key: 'ArrowRight' } )

		expect( s.actions.triggerSeekFlash ).not.toHaveBeenCalled()
	} )

	it( 'steps frames without a flash', () => {
		s.press( { key: '.' } )
		s.press( { key: ',' } )

		expect( vi.mocked( s.actions.frameStep ).mock.calls ).toEqual( [[1, 'keyboard'], [-1, 'keyboard']] )
		expect( s.actions.triggerSeekFlash ).not.toHaveBeenCalled()
	} )

	it( 'seeks to n × 10% for digit n, also when bound by code', () => {
		s.press( { key: '7' } )
		const byCode = setup( { bindings: { seekToPercent: ['Digit3'] } } )
		byCode.press( { key: '#', code: 'Digit3' } )

		expect( s.actions.seekToPercent ).toHaveBeenCalledWith( 70, 'keyboard' )
		expect( byCode.actions.seekToPercent ).toHaveBeenCalledWith( 30, 'keyboard' )
	} )

	it( 'uses the binding position for seekToPercent keys that are not digits', () => {
		const { actions, press } = setup( { bindings: { seekToPercent: ['q', 'w', 'e'] } } )

		press( { key: 'e' } )

		expect( actions.seekToPercent ).toHaveBeenCalledWith( 20, 'keyboard' )
	} )

	it( 'calls onShowShortcuts for ?', () => {
		s.press( { key: '?', shiftKey: true } )

		expect( s.ctx.onShowShortcuts ).toHaveBeenCalledOnce()
	} )

	it( 'leaves unbound keys alone', () => {
		const event = s.press( { key: 'x' } )

		expect( event.defaultPrevented ).toBe( false )
		expect( s.entries ).toEqual( [] )
	} )

	it( 'does nothing when disabled', () => {
		const { actions, press } = setup( false )

		const event = press( { key: 'k' } )

		expect( actions.togglePlay ).not.toHaveBeenCalled()
		expect( event.defaultPrevented ).toBe( false )
	} )

	it( 'neither runs nor prevents a key the guard ignores', () => {
		const input = document.createElement( 'input' )
		document.body.append( input )

		const event = s.press( { key: 'k' }, input )

		expect( s.actions.togglePlay ).not.toHaveBeenCalled()
		expect( event.defaultPrevented ).toBe( false )
	} )

	it( 'prevents but does not rerun a held toggle; non-toggles repeat', () => {
		const held = s.press( { key: ' ', repeat: true } )
		s.press( { key: 'ArrowRight', repeat: true } )

		expect( s.actions.togglePlay ).not.toHaveBeenCalled()
		expect( held.defaultPrevented ).toBe( true )
		expect( s.actions.seekPlusTen ).toHaveBeenCalledOnce()
	} )

	describe( "'before:shortcut'", () => {
		it( 'fires with the action, the binding as written and the key event', () => {
			const listener = vi.fn()
			s.emitter.on( 'before:shortcut', listener )

			const event = s.press( { key: 'K' } )

			expect( listener ).toHaveBeenCalledOnce()
			expect( listener.mock.calls[0][0] ).toMatchObject( { detail: { action: 'togglePlay', binding: 'k' }, nativeEvent: event } )
		} )

		it( 'cancels the action when prevented, but still prevents the key default', () => {
			s.emitter.on( 'before:shortcut', ( e ) => e.preventDefault() )

			const event = s.press( { key: 'k' } )

			expect( s.actions.togglePlay ).not.toHaveBeenCalled()
			expect( event.defaultPrevented ).toBe( true )
		} )
	} )

	it( 'logs a rejected action instead of throwing', async () => {
		vi.mocked( s.actions.toggleFullScreen ).mockRejectedValue( new Error( 'denied' ) )

		s.press( { key: 'f' } )
		await Promise.resolve()

		expect( s.entries ).toContainEqual( expect.objectContaining( { level: 'error', message: 'Shortcut "toggleFullscreen" failed.' } ) )
	} )

	describe( 'custom actions', () => {
		it( 'runs the handler with the player, event and binding, and fires before:shortcut with its name', () => {
			const handler = vi.fn()
			const { ctx, emitter, press } = setup( { actions: { bookmark: { keys: ['b', 'Shift+b'], handler } } } )
			const listener = vi.fn()
			emitter.on( 'before:shortcut', listener )

			const event = press( { key: 'B', shiftKey: true } )

			expect( handler ).toHaveBeenCalledWith( { player: ctx.player, event, binding: 'Shift+b' } )
			expect( listener.mock.calls[0][0].detail ).toEqual( { action: 'bookmark', binding: 'Shift+b' } )
			expect( event.defaultPrevented ).toBe( true )
		} )

		it( 'wins a key over the built-in action', () => {
			const handler = vi.fn()
			const { actions, press } = setup( { actions: { mine: { keys: 'k', handler } } } )

			press( { key: 'k' } )

			expect( handler ).toHaveBeenCalledOnce()
			expect( actions.togglePlay ).not.toHaveBeenCalled()
		} )

		it( 'leaves the key default alone with preventDefault: false', () => {
			const { press } = setup( { actions: { mine: { keys: 'b', handler: () => {}, preventDefault: false } } } )

			expect( press( { key: 'b' } ).defaultPrevented ).toBe( false )
		} )

		it( 'runs on held-key repeats only with repeat: true', () => {
			const once = vi.fn()
			const held = vi.fn()
			const { press } = setup( { actions: { once: { keys: 'b', handler: once }, held: { keys: 'n', handler: held, repeat: true } } } )

			press( { key: 'b', repeat: true } )
			press( { key: 'n', repeat: true } )

			expect( once ).not.toHaveBeenCalled()
			expect( held ).toHaveBeenCalledOnce()
		} )

		it( 'is cancelled by before:shortcut', () => {
			const handler = vi.fn()
			const { emitter, press } = setup( { actions: { mine: { keys: 'b', handler } } } )
			emitter.on( 'before:shortcut', ( e ) => {
				if ( e.detail.action === 'mine' ) e.preventDefault()
			} )

			press( { key: 'b' } )

			expect( handler ).not.toHaveBeenCalled()
		} )

		it( 'catches and logs a throwing handler', () => {
			const { entries, press } = setup( { actions: { broken: { keys: 'b', handler: () => { throw new Error( 'boom' ) } } } } )

			expect( () => press( { key: 'b' } ) ).not.toThrow()
			expect( entries ).toContainEqual( expect.objectContaining( { level: 'error', scope: 'video-player:keyboard', message: 'Shortcut "broken" failed.' } ) )
		} )
	} )
} )
