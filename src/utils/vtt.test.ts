import { describe, expect, it } from 'vitest'
import { parseChaptersVtt, parseVtt, srtToVtt } from './vtt'

describe( 'parseVtt', () => {
	it( 'parses ids, both timestamp forms, settings and multi-line text', () => {
		const vtt = [
			'WEBVTT - Sample file',
			'Kind: captions',
			'',
			'intro',
			'00:01.000 --> 00:04.500 align:start line:0',
			'Hello',
			'<b>world</b>',
			'',
			'01:00:00.000 --> 01:00:02.250',
			'Later',
			'',
		].join( '\n' )

		expect( parseVtt( vtt ) ).toEqual( [
			{ id: 'intro', startTime: 1, endTime: 4.5, text: 'Hello\n<b>world</b>', settings: 'align:start line:0' },
			{ startTime: 3600, endTime: 3602.25, text: 'Later' },
		] )
	} )

	it( 'handles a BOM, CRLF line endings and runs of blank lines', () => {
		const vtt = String.fromCharCode( 0xfeff ) + 'WEBVTT\r\n\r\n\r\n00:00.000 --> 00:01.000\r\nOne\r\n\r\n\r\n00:01.000 --> 00:02.000\r\nTwo\r\n'
		expect( parseVtt( vtt ).map( ( cue ) => cue.text ) ).toEqual( ['One', 'Two'] )
	} )

	it( 'skips NOTE, STYLE and REGION blocks', () => {
		const vtt = [
			'WEBVTT',
			'',
			'NOTE a comment',
			'spanning lines',
			'',
			'STYLE',
			'::cue { color: red }',
			'',
			'REGION',
			'id:fred width:40%',
			'',
			'00:00.000 --> 00:01.000',
			'Cue',
		].join( '\n' )
		expect( parseVtt( vtt ) ).toEqual( [{ startTime: 0, endTime: 1, text: 'Cue' }] )
	} )

	it( 'skips malformed cues and keeps the rest', () => {
		const vtt = [
			'WEBVTT',
			'',
			'00:00 --> 00:01.000',
			'Bad timestamp',
			'',
			'00:05.000 --> 00:04.000',
			'Ends before it starts',
			'',
			'just text',
			'',
			'00:00:01.000 --> 00:00:02.000',
			'Good',
		].join( '\n' )
		expect( parseVtt( vtt ) ).toEqual( [{ startTime: 1, endTime: 2, text: 'Good' }] )
	} )

	it( 'returns no cues for empty or header-only input', () => {
		expect( parseVtt( '' ) ).toEqual( [] )
		expect( parseVtt( 'WEBVTT\n' ) ).toEqual( [] )
	} )
} )

describe( 'srtToVtt', () => {
	it( 'adds the header, converts timestamp commas and keeps cue numbers as ids', () => {
		const srt = '1\r\n00:00:01,000 --> 00:00:02,500\r\nHello, world 00:00:03,000\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nBye\r\n'
		const vtt = srtToVtt( srt )

		expect( vtt ).toBe( 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.500\nHello, world 00:00:03,000\n\n2\n00:00:03.000 --> 00:00:04.000\nBye\n' )
		expect( parseVtt( vtt ) ).toEqual( [
			{ id: '1', startTime: 1, endTime: 2.5, text: 'Hello, world 00:00:03,000' },
			{ id: '2', startTime: 3, endTime: 4, text: 'Bye' },
		] )
	} )
} )

describe( 'parseChaptersVtt', () => {
	it( 'uses cue ids or chapter-<n>, and plain-text titles', () => {
		const vtt = 'WEBVTT\n\nintro\n00:00.000 --> 00:30.000\n<b>Intro</b>\n\n00:30.000 --> 01:00.000\nThe\nmain part\n'
		expect( parseChaptersVtt( vtt ) ).toEqual( [
			{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
			{ id: 'chapter-2', title: 'The main part', startTime: 30, endTime: 60 },
		] )
	} )
} )
