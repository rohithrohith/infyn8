import { describe, expect, it } from 'vitest'
import { qualityLabel } from './quality'

const levels = [
	{ index: 0, height: 360, width: 640, bitrate: 800_000, label: '360p' },
	{ index: 1, height: 720, width: 1280, bitrate: 2_500_000, label: '720p' },
]

describe( 'qualityLabel', () => {
	it( 'shows the playing level next to Auto while ABR is on', () => {
		expect( qualityLabel( levels, -1, 1, 'Auto' ) ).toBe( 'Auto (720p)' )
		expect( qualityLabel( levels, -1, -1, 'Auto' ) ).toBe( 'Auto' )
	} )

	it( 'shows the locked level, ignoring the active one', () => {
		expect( qualityLabel( levels, 0, 1, 'Auto' ) ).toBe( '360p' )
	} )
} )
