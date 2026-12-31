import { describe, expect, it } from 'vitest'
import { formatTime, parseTime } from './time'

describe( 'formatTime', () => {
	it.each( [
		[0, '0:00', '00:00'],
		[5.9, '0:05', '00:05'],
		[83, '1:23', '01:23'],
		[600, '10:00', '10:00'],
		[3723, '1:02:03', '01:02:03'],
		[36000, '10:00:00', '10:00:00'],
	] )( '%s seconds -> %s, padded %s', ( seconds, unpadded, padded ) => {
		expect( formatTime( seconds ) ).toBe( unpadded )
		expect( formatTime( seconds, { pad: true } ) ).toBe( padded )
	} )

	it( 'shows hours for every value with hours: always', () => {
		expect( formatTime( 83, { hours: 'always' } ) ).toBe( '0:01:23' )
		expect( formatTime( 83, { pad: true, hours: 'always' } ) ).toBe( '00:01:23' )
	} )

	// The inverted time display shows the remaining time as a negative value.
	it( 'prefixes negative values with "- "', () => {
		expect( formatTime( -83, { pad: true } ) ).toBe( '- 01:23' )
		expect( formatTime( -3723 ) ).toBe( '- 1:02:03' )
	} )

	it( 'formats non-finite input as zero', () => {
		expect( formatTime( NaN ) ).toBe( '0:00' )
		expect( formatTime( Infinity, { pad: true } ) ).toBe( '00:00' )
		expect( formatTime( -Infinity ) ).toBe( '0:00' )
	} )
} )

describe( 'parseTime', () => {
	it.each( [
		[90, 90],
		[0, 0],
		['90', 90],
		['45.5', 45.5],
		[' 30 ', 30],
		['1:30', 90],
		['90:00', 5400],
		['01:02:03', 3723],
		['1:02:03.250', 3723.25],
		['1h2m3s', 3723],
		['1h 30m', 5400],
		['2m', 120],
		['30s', 30],
		['1.5s', 1.5],
		['2H', 7200],
	] )( '%j -> %s', ( input, expected ) => {
		expect( parseTime( input ) ).toBe( expected )
	} )

	it.each( [
		-1, NaN, Infinity,
		'', '   ', 'abc', '-5', '1:', ':30', '1:60', '1:60:00', '1:2:3:4', '1.2.3', 'h', '1x', '2m1h', '1,5',
	] )( 'rejects %j', ( input ) => {
		expect( parseTime( input ) ).toBeNull()
	} )
} )
