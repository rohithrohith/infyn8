import { describe, expect, it } from 'vitest'
import { levelLabel, qualityLabel } from './quality'
import { DEFAULT_STRINGS } from '../strings'

const levels = [
	{ index: 0, height: 360, width: 640, bitrate: 800_000, label: '360p' },
	{ index: 1, height: 720, width: 1280, bitrate: 2_500_000, label: '720p' },
]

describe( 'qualityLabel', () => {
	it( 'shows the playing level next to Auto while ABR is on', () => {
		expect( qualityLabel( levels, -1, 1 ) ).toBe( 'Auto (720p)' )
		expect( qualityLabel( levels, -1, -1 ) ).toBe( 'Auto' )
	} )

	it( 'shows the locked level, ignoring the active one', () => {
		expect( qualityLabel( levels, 0, 1 ) ).toBe( '360p' )
	} )

	it( 'formats every part through the given strings', () => {
		const strings = { ...DEFAULT_STRINGS, auto: 'स्वतः', autoQuality: '{quality} · {auto}', qualityHeight: '{height}पी' }

		expect( qualityLabel( levels, -1, 1, strings ) ).toBe( '720पी · स्वतः' )
		expect( levelLabel( { height: 0, bitrate: 800_000 }, { ...DEFAULT_STRINGS, qualityBitrate: '{kbps} kb/s' } ) ).toBe( '800 kb/s' )
	} )
} )
