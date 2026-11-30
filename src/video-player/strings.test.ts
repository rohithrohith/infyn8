import { describe, expect, it } from 'vitest'
import { DEFAULT_STRINGS, formatPlayerString, formatString, mergeStrings, type VideoPlayerStrings } from './strings'
import { formatClockTime } from '../utilities/video-player/helpers'

describe( 'formatString', () => {
	it( 'fills each placeholder from the values', () => {
		expect( formatString( '{current} of {duration}', { current: '1:23', duration: '5:00' } ) ).toBe( '1:23 of 5:00' )
	} )

	it( 'accepts numbers and fills repeated placeholders', () => {
		expect( formatString( '{n} and {n}', { n: 10 } ) ).toBe( '10 and 10' )
	} )

	it( 'leaves placeholders without a value untouched', () => {
		expect( formatString( 'Seek {seconds} {unit}', { seconds: 5 } ) ).toBe( 'Seek 5 {unit}' )
	} )

	it( 'formats the default seek templates', () => {
		expect( formatString( DEFAULT_STRINGS.seekForward, { seconds: 10 } ) ).toBe( 'Seek forward 10 seconds' )
		expect( formatString( DEFAULT_STRINGS.seekBackward, { seconds: 5 } ) ).toBe( 'Seek backward 5 seconds' )
	} )
} )

describe( 'formatPlayerString', () => {
	it( "fills the key's placeholders from the given strings", () => {
		const strings = { ...DEFAULT_STRINGS, seekSliderValue: '{duration} में से {current}' }

		expect( formatPlayerString( strings, 'seekSliderValue', { current: '0:10', duration: '1:00' } ) ).toBe( '1:00 में से 0:10' )
	} )

	it( 'requires a value for every placeholder of the key', () => {
		// @ts-expect-error `duration` is missing.
		formatPlayerString( DEFAULT_STRINGS, 'seekSliderValue', { current: '0:10' } )
		// @ts-expect-error `percent` is not a placeholder of seekForward.
		formatPlayerString( DEFAULT_STRINGS, 'seekForward', { percent: 5 } )
	} )
} )

describe( 'mergeStrings', () => {
	it( 'layers overrides key by key; later layers win', () => {
		const merged = mergeStrings( DEFAULT_STRINGS, { play: 'चलाएँ', pause: 'रोकें' }, { pause: 'विराम' } )

		expect( merged ).toMatchObject( { play: 'चलाएँ', pause: 'विराम', mute: 'Mute' } )
	} )

	it( 'keeps the base text for missing, undefined and non-string values, and drops unknown keys', () => {
		const partial = { play: undefined, pause: 42, mute: '', nope: 'x' } as unknown as Partial<VideoPlayerStrings>
		const merged = mergeStrings( DEFAULT_STRINGS, undefined, partial )

		expect( merged ).toMatchObject( { play: 'Play', pause: 'Pause', mute: '', volume: 'Volume' } )
		expect( merged ).not.toHaveProperty( 'nope' )
	} )
} )

describe( 'formatClockTime', () => {
	it.each( [
		[0, '0:00'],
		[5.9, '0:05'],
		[83, '1:23'],
		[300, '5:00'],
		[3723, '1:02:03'],
	] )( '%s seconds -> %s', ( seconds, expected ) => {
		expect( formatClockTime( seconds ) ).toBe( expected )
	} )

	it( 'treats negative and non-finite input as zero', () => {
		expect( formatClockTime( -4 ) ).toBe( '0:00' )
		expect( formatClockTime( NaN ) ).toBe( '0:00' )
		expect( formatClockTime( Infinity ) ).toBe( '0:00' )
	} )
} )
