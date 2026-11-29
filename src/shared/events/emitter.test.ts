import { describe, expect, it, vi } from 'vitest'
import { createLogger, type LogEntry } from '../logger'
import { createEmitter } from './emitter'

type TestMap = {
	play: void
	seek: { time: number }
	'before:seek': { time: number }
}

const PLAYER = { id: 'player' }

const setup = () => {
	const entries: LogEntry[] = []
	const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ) )
	const emitter = createEmitter<TestMap, typeof PLAYER>( { getPlayer: () => PLAYER, logger } )
	return { emitter, entries }
}

describe( 'createEmitter', () => {
	describe( 'on / fire', () => {
		it( 'calls the handler with a populated event', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			const native = new Event( 'seeked' )
			emitter.on( 'seek', handler )

			const returned = emitter.fire( 'seek', { time: 5 }, native )

			expect( handler ).toHaveBeenCalledTimes( 1 )
			const event = handler.mock.calls[0][0]
			expect( event ).toBe( returned )
			expect( event ).toMatchObject( { type: 'seek', detail: { time: 5 }, player: PLAYER, nativeEvent: native } )
			expect( typeof event.timeStamp ).toBe( 'number' )
		} )

		it( 'only calls handlers for the fired type', () => {
			const { emitter } = setup()
			const onPlay = vi.fn()
			emitter.on( 'play', onPlay )

			emitter.fire( 'seek', { time: 1 } )

			expect( onPlay ).not.toHaveBeenCalled()
		} )

		it( 'supports custom event names', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			emitter.on( 'custom:thing', handler )

			emitter.fire( 'custom:thing', 42 )

			expect( handler.mock.calls[0][0].detail ).toBe( 42 )
		} )

		it( 'calls handlers in registration order', () => {
			const { emitter } = setup()
			const calls: string[] = []
			emitter.on( 'play', () => calls.push( 'a' ) )
			emitter.on( 'play', () => calls.push( 'b' ) )

			emitter.fire( 'play' )

			expect( calls ).toEqual( ['a', 'b'] )
		} )

		it( 'runs a handler registered twice twice', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			emitter.on( 'play', handler )
			emitter.on( 'play', handler )

			emitter.fire( 'play' )

			expect( handler ).toHaveBeenCalledTimes( 2 )
		} )
	} )

	describe( 'dispose', () => {
		it( 'removes the listener it was returned for', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			const dispose = emitter.on( 'play', handler )

			dispose()
			emitter.fire( 'play' )

			expect( handler ).not.toHaveBeenCalled()
			expect( emitter.listenerCount( 'play' ) ).toBe( 0 )
		} )

		it( 'only removes its own registration of a duplicate handler', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			const dispose = emitter.on( 'play', handler )
			emitter.on( 'play', handler )

			dispose()
			emitter.fire( 'play' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'is a no-op when called again', () => {
			const { emitter } = setup()
			const dispose = emitter.on( 'play', vi.fn() )
			emitter.on( 'play', vi.fn() )

			dispose()
			dispose()

			expect( emitter.listenerCount( 'play' ) ).toBe( 1 )
		} )

		it( 'removes a once listener before it fires', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			const dispose = emitter.once( 'play', handler )

			dispose()
			emitter.fire( 'play' )

			expect( handler ).not.toHaveBeenCalled()
		} )
	} )

	describe( 'off', () => {
		it( 'removes every registration of the given handler', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			const other = vi.fn()
			emitter.on( 'play', handler )
			emitter.on( 'play', handler )
			emitter.on( 'play', other )

			emitter.off( 'play', handler )
			emitter.fire( 'play' )

			expect( handler ).not.toHaveBeenCalled()
			expect( other ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'removes every handler for the type when no handler is given', () => {
			const { emitter } = setup()
			const a = vi.fn()
			const b = vi.fn()
			const onSeek = vi.fn()
			emitter.on( 'play', a )
			emitter.on( 'play', b )
			emitter.on( 'seek', onSeek )

			emitter.off( 'play' )
			emitter.fire( 'play' )
			emitter.fire( 'seek', { time: 0 } )

			expect( a ).not.toHaveBeenCalled()
			expect( b ).not.toHaveBeenCalled()
			expect( onSeek ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'ignores unknown types and handlers', () => {
			const { emitter } = setup()
			emitter.on( 'play', vi.fn() )

			expect( () => emitter.off( 'seek' ) ).not.toThrow()
			emitter.off( 'play', vi.fn() )

			expect( emitter.listenerCount( 'play' ) ).toBe( 1 )
		} )

		it( 'removes once listeners', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			emitter.once( 'play', handler )

			emitter.off( 'play', handler )
			emitter.fire( 'play' )

			expect( handler ).not.toHaveBeenCalled()
		} )
	} )

	describe( 'once', () => {
		it( 'runs only on the first fire', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			emitter.once( 'play', handler )

			emitter.fire( 'play' )
			emitter.fire( 'play' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
			expect( emitter.listenerCount( 'play' ) ).toBe( 0 )
		} )

		it( 'does not run again when the handler re-fires the same event', () => {
			const { emitter } = setup()
			const handler = vi.fn( () => {
				emitter.fire( 'play' )
			} )
			emitter.once( 'play', handler )

			emitter.fire( 'play' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'is removed even when the handler throws', () => {
			const { emitter } = setup()
			const handler = vi.fn( () => {
				throw new Error( 'boom' )
			} )
			emitter.once( 'play', handler )

			emitter.fire( 'play' )
			emitter.fire( 'play' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
		} )
	} )

	describe( 'AbortSignal', () => {
		it( 'removes an on listener when aborted', () => {
			const { emitter } = setup()
			const controller = new AbortController()
			const handler = vi.fn()
			emitter.on( 'play', handler, { signal: controller.signal } )

			emitter.fire( 'play' )
			controller.abort()
			emitter.fire( 'play' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
			expect( emitter.listenerCount( 'play' ) ).toBe( 0 )
		} )

		it( 'removes a once listener when aborted before it fires', () => {
			const { emitter } = setup()
			const controller = new AbortController()
			const handler = vi.fn()
			emitter.once( 'play', handler, { signal: controller.signal } )

			controller.abort()
			emitter.fire( 'play' )

			expect( handler ).not.toHaveBeenCalled()
			expect( emitter.listenerCount( 'play' ) ).toBe( 0 )
		} )

		it( 'does not register when the signal is already aborted', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			const dispose = emitter.on( 'play', handler, { signal: AbortSignal.abort() } )

			emitter.fire( 'play' )

			expect( handler ).not.toHaveBeenCalled()
			expect( emitter.listenerCount() ).toBe( 0 )
			expect( () => dispose() ).not.toThrow()
		} )

		it( 'stops listening to the signal once the listener is removed', () => {
			const { emitter } = setup()
			const controller = new AbortController()
			const removeSpy = vi.spyOn( controller.signal, 'removeEventListener' )
			const dispose = emitter.on( 'play', vi.fn(), { signal: controller.signal } )

			dispose()

			expect( removeSpy ).toHaveBeenCalledWith( 'abort', expect.any( Function ) )
		} )

		it( 'stops listening to the signal once a once listener has fired', () => {
			const { emitter } = setup()
			const controller = new AbortController()
			const removeSpy = vi.spyOn( controller.signal, 'removeEventListener' )
			emitter.once( 'play', vi.fn(), { signal: controller.signal } )

			emitter.fire( 'play' )

			expect( removeSpy ).toHaveBeenCalledWith( 'abort', expect.any( Function ) )
		} )

		it( 'only removes the listener it was passed with', () => {
			const { emitter } = setup()
			const controller = new AbortController()
			const aborted = vi.fn()
			const kept = vi.fn()
			emitter.on( 'play', aborted, { signal: controller.signal } )
			emitter.on( 'play', kept )

			controller.abort()
			emitter.fire( 'play' )

			expect( aborted ).not.toHaveBeenCalled()
			expect( kept ).toHaveBeenCalledTimes( 1 )
		} )
	} )

	describe( 'wildcard', () => {
		it( 'receives every event after its specific listeners', () => {
			const { emitter } = setup()
			const calls: string[] = []
			emitter.on( '*', ( e ) => calls.push( `*:${e.type}` ) )
			emitter.on( 'play', () => calls.push( 'play' ) )
			emitter.on( 'seek', () => calls.push( 'seek' ) )

			emitter.fire( 'play' )
			emitter.fire( 'seek', { time: 1 } )
			emitter.fire( 'custom' )

			expect( calls ).toEqual( ['play', '*:play', 'seek', '*:seek', '*:custom'] )
		} )

		it( 'receives the same event object as specific listeners', () => {
			const { emitter } = setup()
			const specific = vi.fn()
			const wildcard = vi.fn()
			emitter.on( 'play', specific )
			emitter.on( '*', wildcard )

			emitter.fire( 'play' )

			expect( wildcard.mock.calls[0][0] ).toBe( specific.mock.calls[0][0] )
		} )

		it( 'supports once and off', () => {
			const { emitter } = setup()
			const onceHandler = vi.fn()
			const onHandler = vi.fn()
			emitter.once( '*', onceHandler )
			emitter.on( '*', onHandler )

			emitter.fire( 'play' )
			emitter.off( '*', onHandler )
			emitter.fire( 'play' )

			expect( onceHandler ).toHaveBeenCalledTimes( 1 )
			expect( onHandler ).toHaveBeenCalledTimes( 1 )
		} )
	} )

	describe( 'changes during fire', () => {
		it( 'skips a handler removed by an earlier handler', () => {
			const { emitter } = setup()
			const second = vi.fn()
			emitter.on( 'play', () => emitter.off( 'play', second ) )
			emitter.on( 'play', second )

			emitter.fire( 'play' )

			expect( second ).not.toHaveBeenCalled()
		} )

		it( 'skips a wildcard handler removed by a specific handler', () => {
			const { emitter } = setup()
			const wildcard = vi.fn()
			const dispose = emitter.on( '*', wildcard )
			emitter.on( 'play', () => dispose() )

			emitter.fire( 'play' )

			expect( wildcard ).not.toHaveBeenCalled()
		} )

		it( 'runs a handler added during fire on the next fire only', () => {
			const { emitter } = setup()
			const added = vi.fn()
			const addedWildcard = vi.fn()
			emitter.once( 'play', () => {
				emitter.on( 'play', added )
				emitter.on( '*', addedWildcard )
			} )

			emitter.fire( 'play' )
			expect( added ).not.toHaveBeenCalled()
			expect( addedWildcard ).not.toHaveBeenCalled()

			emitter.fire( 'play' )
			expect( added ).toHaveBeenCalledTimes( 1 )
			expect( addedWildcard ).toHaveBeenCalledTimes( 1 )
		} )
	} )

	describe( 'throwing handlers', () => {
		it( 'are isolated from other handlers and from the caller', () => {
			const { emitter } = setup()
			const after = vi.fn()
			const wildcard = vi.fn()
			emitter.on( 'play', () => {
				throw new Error( 'boom' )
			} )
			emitter.on( 'play', after )
			emitter.on( '*', wildcard )

			expect( () => emitter.fire( 'play' ) ).not.toThrow()
			expect( after ).toHaveBeenCalledTimes( 1 )
			expect( wildcard ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'are logged as errors under the events scope', () => {
			const { emitter, entries } = setup()
			const error = new Error( 'boom' )
			emitter.on( 'play', () => {
				throw error
			} )

			emitter.fire( 'play' )

			expect( entries ).toHaveLength( 1 )
			expect( entries[0] ).toMatchObject( { level: 'error', scope: 'events', message: '"play" handler threw', args: [error] } )
		} )
	} )

	describe( 'preventDefault', () => {
		it( 'sets defaultPrevented on before:* events', () => {
			const { emitter } = setup()
			emitter.on( 'before:seek', ( e ) => e.preventDefault() )

			const event = emitter.fire( 'before:seek', { time: 3 } )

			expect( event.defaultPrevented ).toBe( true )
		} )

		it( 'is visible to later handlers of a before:* event', () => {
			const { emitter } = setup()
			const seen: boolean[] = []
			emitter.on( 'before:seek', ( e ) => seen.push( e.defaultPrevented ) )
			emitter.on( 'before:seek', ( e ) => e.preventDefault() )
			emitter.on( '*', ( e ) => seen.push( e.defaultPrevented ) )

			emitter.fire( 'before:seek', { time: 3 } )

			expect( seen ).toEqual( [false, true] )
		} )

		it( 'is a no-op on other events', () => {
			const { emitter } = setup()
			emitter.on( 'seek', ( e ) => e.preventDefault() )
			emitter.on( 'custom:before:thing', ( e ) => e.preventDefault() )

			expect( emitter.fire( 'seek', { time: 3 } ).defaultPrevented ).toBe( false )
			expect( emitter.fire( 'custom:before:thing' ).defaultPrevented ).toBe( false )
		} )

		it( 'is false when nobody prevents', () => {
			const { emitter } = setup()

			expect( emitter.fire( 'before:seek', { time: 3 } ).defaultPrevented ).toBe( false )
		} )
	} )

	describe( 'listenerCount', () => {
		it( 'counts listeners for one type', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			emitter.on( 'play', handler )
			emitter.on( 'play', handler )
			emitter.once( 'play', vi.fn() )
			emitter.on( 'seek', vi.fn() )

			expect( emitter.listenerCount( 'play' ) ).toBe( 3 )
			expect( emitter.listenerCount( 'seek' ) ).toBe( 1 )
			expect( emitter.listenerCount( 'before:seek' ) ).toBe( 0 )
		} )

		it( 'counts every listener, wildcard included, without a type', () => {
			const { emitter } = setup()
			expect( emitter.listenerCount() ).toBe( 0 )

			emitter.on( 'play', vi.fn() )
			emitter.on( 'seek', vi.fn() )
			emitter.on( '*', vi.fn() )

			expect( emitter.listenerCount() ).toBe( 3 )
			expect( emitter.listenerCount( '*' ) ).toBe( 1 )
		} )
	} )

	describe( 'clear', () => {
		it( 'removes every listener, wildcard ones included', () => {
			const { emitter } = setup()
			const handler = vi.fn()
			emitter.on( 'play', handler )
			emitter.once( 'seek', handler )
			emitter.on( '*', handler )

			emitter.clear()
			emitter.fire( 'play' )
			emitter.fire( 'seek', { time: 0 } )

			expect( handler ).not.toHaveBeenCalled()
			expect( emitter.listenerCount() ).toBe( 0 )
		} )
	} )

	it( 'reads the player on every fire', () => {
		let player = { id: 'first' }
		const emitter = createEmitter<TestMap, { id: string }>( {
			getPlayer: () => player,
			logger: createLogger( () => ( { level: 'silent' } ) ),
		} )

		const first = emitter.fire( 'play' )
		player = { id: 'second' }
		const second = emitter.fire( 'play' )

		expect( first.player.id ).toBe( 'first' )
		expect( second.player.id ).toBe( 'second' )
	} )
} )
