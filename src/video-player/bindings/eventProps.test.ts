import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmitter } from '../../shared/events/emitter'
import { createLogger } from '../../shared/logger'
import type { VideoPlayerEventMap } from '../events'
import type { VideoPlayerInstance } from '../instance'
import { bindEventHandlerProps, isEventHandlerProp } from './eventProps'

const createTestEmitter = () => createEmitter<VideoPlayerEventMap, VideoPlayerInstance>( {
	getPlayer: () => ( {} as VideoPlayerInstance ),
	logger: createLogger( () => ( { level: 'silent' } ) ),
} )

describe( 'isEventHandlerProp', () => {
	afterEach( () => vi.unstubAllGlobals() )

	it.each( [
		'onTimeUpdate',
		'onLoadedMetadata',
		'onPlay',
		'onError',
		'onChapterChange',
		'onTimelineEventsChange',
		'onBeforeSeek',
		'onBeforeRateChange',
	] )( 'treats declared event prop %s as a player event prop', ( name ) => {
		expect( isEventHandlerProp( name ) ).toBe( true )
	} )

	it.each( ['onAdStart', 'onAnalyticsBeacon', 'onCustom'] )( 'treats custom event prop %s as a player event prop', ( name ) => {
		expect( isEventHandlerProp( name ) ).toBe( true )
	} )

	it.each( [
		'onClick',
		'onClickCapture',
		'onPointerDown',
		'onKeyDown',
		'onContextMenu',
		'onLoadStart',
		'onSuspend',
		'onDoubleClick',
		'onDoubleClickCapture',
		'onCompositionStart',
		'onCompositionUpdate',
		'onCompositionEnd',
		'onBeforeInput',
	] )( 'passes DOM event prop %s to <video>', ( name ) => {
		expect( isEventHandlerProp( name ) ).toBe( false )
	} )

	it.each( ['src', 'poster', 'className', 'muted', 'one', 'online', 'onclick', 'on'] )( 'passes non-handler prop %s to <video>', ( name ) => {
		expect( isEventHandlerProp( name ) ).toBe( false )
	} )

	it( 'treats only declared event props as player props without a DOM', () => {
		vi.stubGlobal( 'HTMLVideoElement', undefined )

		expect( isEventHandlerProp( 'onTimeUpdate' ) ).toBe( true )
		expect( isEventHandlerProp( 'onAdStart' ) ).toBe( false )
		expect( isEventHandlerProp( 'onClick' ) ).toBe( false )
	} )
} )

describe( 'bindEventHandlerProps', () => {
	it( 'calls the matching declared event prop with the event', () => {
		const emitter = createTestEmitter()
		const onTimeUpdate = vi.fn()
		bindEventHandlerProps( emitter, () => ( { onTimeUpdate } ) )

		const event = emitter.fire( 'timeupdate', { time: 1, duration: 10 } )

		expect( onTimeUpdate ).toHaveBeenCalledExactlyOnceWith( event )
	} )

	it( 'calls the matching custom event prop', () => {
		const emitter = createTestEmitter()
		const onAdStart = vi.fn()
		bindEventHandlerProps( emitter, () => ( { onAdStart } ) )

		emitter.fire( 'ad:start', { adId: 'a' } )

		expect( onAdStart ).toHaveBeenCalledTimes( 1 )
		expect( onAdStart.mock.calls[0][0].detail ).toEqual( { adId: 'a' } )
	} )

	it( 'does not call DOM event props for custom events of the same name', () => {
		const emitter = createTestEmitter()
		const onClick = vi.fn()
		bindEventHandlerProps( emitter, () => ( { onClick } ) )

		emitter.fire( 'click' )

		expect( onClick ).not.toHaveBeenCalled()
	} )

	it( 'only calls the prop for the fired event', () => {
		const emitter = createTestEmitter()
		const onPlay = vi.fn()
		const onPause = vi.fn()
		bindEventHandlerProps( emitter, () => ( { onPlay, onPause } ) )

		emitter.fire( 'play' )

		expect( onPlay ).toHaveBeenCalledTimes( 1 )
		expect( onPause ).not.toHaveBeenCalled()
	} )

	it( 'reads props at fire time', () => {
		const emitter = createTestEmitter()
		const first = vi.fn()
		const second = vi.fn()
		let props: object = {}
		bindEventHandlerProps( emitter, () => props )

		emitter.fire( 'play' )
		props = { onPlay: first }
		emitter.fire( 'play' )
		props = { onPlay: second }
		emitter.fire( 'play' )

		expect( first ).toHaveBeenCalledTimes( 1 )
		expect( second ).toHaveBeenCalledTimes( 1 )
	} )

	it( 'ignores props that are not functions', () => {
		const emitter = createTestEmitter()
		bindEventHandlerProps( emitter, () => ( { onPlay: 'not a function' } ) )

		expect( () => emitter.fire( 'play' ) ).not.toThrow()
	} )

	it( 'lets a before:* prop cancel the event', () => {
		const emitter = createTestEmitter()
		bindEventHandlerProps( emitter, () => ( { onBeforePlay: ( e: { preventDefault: () => void } ) => e.preventDefault() } ) )

		expect( emitter.fire( 'before:play' ).defaultPrevented ).toBe( true )
	} )

	it( 'stops calling props once disposed', () => {
		const emitter = createTestEmitter()
		const onPlay = vi.fn()
		const dispose = bindEventHandlerProps( emitter, () => ( { onPlay } ) )

		dispose()
		emitter.fire( 'play' )

		expect( onPlay ).not.toHaveBeenCalled()
		expect( emitter.listenerCount() ).toBe( 0 )
	} )
} )
