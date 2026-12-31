import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installMediaStubs, setMediaState } from '../test/media'
import { getBufferedEnd, getBufferedRanges, isLive } from './element'

describe( 'element helpers', () => {
	let restore: () => void
	let video: HTMLVideoElement

	beforeEach( () => {
		restore = installMediaStubs()
		video = document.createElement( 'video' )
		setMediaState( video, { buffered: [[0, 10], [20, 30]] } )
	} )

	afterEach( () => restore() )

	it( 'getBufferedRanges lists every range', () => {
		expect( getBufferedRanges( video ) ).toEqual( [{ start: 0, end: 10 }, { start: 20, end: 30 }] )
	} )

	it( 'getBufferedEnd is the end of the range holding the playhead, edges included', () => {
		setMediaState( video, { currentTime: 20 } )
		expect( getBufferedEnd( video ) ).toBe( 30 )

		setMediaState( video, { currentTime: 15 } )
		expect( getBufferedEnd( video ) ).toBeNull()
	} )

	it( 'isLive is true only for an infinite duration', () => {
		setMediaState( video, { duration: Infinity } )
		expect( isLive( video ) ).toBe( true )

		setMediaState( video, { duration: NaN } )
		expect( isLive( video ) ).toBe( false )
	} )
} )
