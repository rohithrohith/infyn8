import { describe, expect, it } from 'vitest'
import { isBehindLiveEdge, NATIVE_LIVE_TOLERANCE } from './live'

describe( 'isBehindLiveEdge', () => {
	it( 'with hls.js, allows two target durations behind the live sync position', () => {
		const hls = { seekableEnd: 130, liveSyncPosition: 124, targetDuration: 2 }

		expect( isBehindLiveEdge( { ...hls, currentTime: 120 } ) ).toBe( false )
		expect( isBehindLiveEdge( { ...hls, currentTime: 119.9 } ) ).toBe( true )
	} )

	it( 'with hls.js, ignores the seekable end', () => {
		expect( isBehindLiveEdge( { currentTime: 90, seekableEnd: 200, liveSyncPosition: 100, targetDuration: 6 } ) ).toBe( false )
	} )

	it( 'without hls.js, allows NATIVE_LIVE_TOLERANCE seconds behind the seekable end', () => {
		const native = { seekableEnd: 100, liveSyncPosition: null, targetDuration: null }

		expect( isBehindLiveEdge( { ...native, currentTime: 100 - NATIVE_LIVE_TOLERANCE } ) ).toBe( false )
		expect( isBehindLiveEdge( { ...native, currentTime: 99 - NATIVE_LIVE_TOLERANCE } ) ).toBe( true )
	} )

	it( 'falls back to the seekable end while hls.js has no live sync position yet', () => {
		expect( isBehindLiveEdge( { currentTime: 10, seekableEnd: 100, liveSyncPosition: null, targetDuration: 2 } ) ).toBe( true )
	} )

	it( 'is not behind when nothing is known', () => {
		expect( isBehindLiveEdge( { currentTime: 0, seekableEnd: null, liveSyncPosition: null, targetDuration: null } ) ).toBe( false )
	} )
} )
