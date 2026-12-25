import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, loadConfig, toPlayerProps } from './config'
import { createCustomSource, findSource, HLS_TYPE, SOURCES, sourceCredits } from './sources'

const bundled = findSource( 'ed-mp4' )!

describe( 'loadConfig', () => {
	beforeEach( () => localStorage.clear() )

	it( 'loads a config saved before the newer keys existed with their defaults', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { sideBySide: true } ) )

		expect( loadConfig() ).toMatchObject( {
			sideBySide: true,
			timelineEvents: true,
			source: 'ed-mp4',
			openGroups: DEFAULT_CONFIG.openGroups,
		} )
	} )

	it( 'loads a config with the removed theme key and drops it', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { theme: 'dark', hindi: true } ) )

		const config = loadConfig()
		expect( config ).toMatchObject( { hindi: true, controls: true } )
		expect( config ).not.toHaveProperty( 'theme' )
	} )

	it( 'keeps a saved bundled source, and falls back to the default for the unkept custom media or an old value', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { source: 'sintel-hls' } ) )
		expect( loadConfig().source ).toBe( 'sintel-hls' )

		for ( const source of ['custom', 'hls'] ) {
			localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { source } ) )
			expect( loadConfig().source ).toBe( 'ed-mp4' )
		}
	} )
} )

describe( 'toPlayerProps', () => {
	it( 'passes the timeline events only while timelineEvents is on', () => {
		expect( toPlayerProps( DEFAULT_CONFIG, bundled ).timelineData ).toHaveProperty( 'events', bundled.events )
		expect( toPlayerProps( { ...DEFAULT_CONFIG, timelineEvents: false }, bundled ).timelineData ).not.toHaveProperty( 'events' )
	} )

	it( 'passes the source\'s chapters with the second one locked only while lockedChapter is on', () => {
		expect( toPlayerProps( DEFAULT_CONFIG, bundled ).timelineData?.chapters ).toEqual( [] )

		const chapters = toPlayerProps( { ...DEFAULT_CONFIG, lockedChapter: true }, bundled ).timelineData?.chapters ?? []
		expect( chapters.map( ( chapter ) => chapter.id ) ).toEqual( bundled.chapters?.map( ( chapter ) => chapter.id ) )
		expect( chapters.filter( ( chapter ) => chapter.playable === false ).map( ( chapter ) => chapter.id ) ).toEqual( [bundled.chapters?.[1].id] )
	} )

	it( 'loads bundled media cross-origin but the user\'s own URL as is, with the HLS type when asked', () => {
		expect( toPlayerProps( DEFAULT_CONFIG, bundled ) ).toMatchObject( { crossOrigin: 'anonymous', type: undefined } )

		const custom = toPlayerProps( DEFAULT_CONFIG, createCustomSource( 'https://example.com/live', 'https://example.com/live', true ) )
		expect( custom ).toMatchObject( { src: 'https://example.com/live', type: HLS_TYPE, crossOrigin: undefined } )
	} )
} )

describe( 'sourceCredits', () => {
	it( 'credits each film once, however many formats it is offered in', () => {
		expect( SOURCES.length ).toBeGreaterThan( 2 )
		expect( sourceCredits().map( ( credit ) => credit.work ) ).toEqual( ['Sintel', 'Elephants Dream'] )
	} )
} )
